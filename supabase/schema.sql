-- ============================================================================
-- EduPath AI: Autonomous Multi-Agent Engineering Admission Platform
-- Target: Supabase PostgreSQL (Free Tier Compatible, RLS Secured)
-- Step 1: Complete Production Schema
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. STUDENTS TABLE (One-time Smart Profile + Quota & Advisor Snapshots)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  dob DATE NOT NULL,
  phone TEXT,
  email TEXT,

  -- Domicile & Socio-Economic Profile
  state TEXT NOT NULL DEFAULT 'Madhya Pradesh',
  district TEXT,
  domicile_years INTEGER DEFAULT 10,
  category TEXT NOT NULL CHECK (category IN ('GEN', 'OBC', 'SC', 'ST', 'EWS')),
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  pwd_status BOOLEAN NOT NULL DEFAULT FALSE,
  annual_family_income_inr BIGINT NOT NULL DEFAULT 0,
  is_tfw_eligible BOOLEAN GENERATED ALWAYS AS (annual_family_income_inr <= 800000) STORED,

  -- Class 10 / 12 PCM & Entrance Exam Scores
  board TEXT NOT NULL DEFAULT 'MPBSE', -- CBSE, MPBSE, ICSE, Other
  class_10_percent NUMERIC(5,2) CHECK (class_10_percent >= 0 AND class_10_percent <= 100),
  class_12_expected_percent NUMERIC(5,2) CHECK (class_12_expected_percent >= 0 AND class_12_expected_percent <= 100),
  pcm_percent NUMERIC(5,2) CHECK (pcm_percent >= 0 AND pcm_percent <= 100),
  jee_main_percentile NUMERIC(7,4) CHECK (jee_main_percentile >= 0 AND jee_main_percentile <= 100),
  jee_main_crl_rank INTEGER CHECK (jee_main_crl_rank > 0),
  mock_test_score_300 INTEGER CHECK (mock_test_score_300 >= 0 AND mock_test_score_300 <= 300),

  -- Preferences & Budget
  target_exams TEXT[] NOT NULL DEFAULT ARRAY['JEE_MAIN', 'MP_DTE'],
  preferred_branches TEXT[] NOT NULL DEFAULT ARRAY['CSE', 'AI_ML', 'ECE'],
  preferred_states TEXT[] NOT NULL DEFAULT ARRAY['Madhya Pradesh', 'All India'],
  max_annual_budget_inr INTEGER NOT NULL DEFAULT 150000,
  preferred_language TEXT NOT NULL DEFAULT 'hi' CHECK (preferred_language IN ('hi', 'en')),

  -- AI Agent Outputs & Status
  profile_completion_pct INTEGER NOT NULL DEFAULT 0 CHECK (profile_completion_pct >= 0 AND profile_completion_pct <= 100),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  eligible_quotas JSONB NOT NULL DEFAULT '[]'::jsonb,
  advisor_summary JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. DOCUMENTS TABLE (DigiLocker PDFs & Manual Vault + Verification Checks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (
    doc_type IN (
      'marksheet_10',
      'marksheet_12',
      'jee_scorecard',
      'income_cert',
      'caste_cert',
      'domicile_cert',
      'aadhaar_digilocker',
      'tfw_affidavit',
      'other'
    )
  ),
  source TEXT NOT NULL DEFAULT 'digilocker_pdf' CHECK (source IN ('digilocker_pdf', 'manual_upload')),
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  file_size_bytes INTEGER NOT NULL DEFAULT 0,

  -- OCR / AI Extraction & Verification
  extracted_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  extracted_name TEXT,
  name_match_score NUMERIC(5,2) DEFAULT 0,
  name_matched BOOLEAN NOT NULL DEFAULT FALSE,
  issued_date DATE,
  expiry_date DATE,
  is_expired BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'verified', 'mismatch', 'expired', 'failed')
  ),
  verification_notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_documents_student_id ON public.documents(student_id);
CREATE INDEX idx_documents_doc_type ON public.documents(student_id, doc_type);

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. EXAMS TABLE (National & State Engineering Entrance / Counselling Radar)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, -- e.g. JEE_MAIN_S1_2027, MP_DTE_2027, BITSAT_2027
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  conducting_body TEXT NOT NULL,
  exam_level TEXT NOT NULL CHECK (exam_level IN ('national', 'state', 'private', 'counselling')),
  applicable_states TEXT[] NOT NULL DEFAULT ARRAY['All India'],

  -- Eligibility Rules
  min_pcm_percent NUMERIC(5,2) DEFAULT 45.00,
  min_aggregate_percent NUMERIC(5,2) DEFAULT 45.00,
  eligibility_notes_en TEXT,
  eligibility_notes_hi TEXT,

  -- Key Dates & Fees
  registration_start DATE,
  registration_deadline DATE NOT NULL,
  correction_window_end DATE,
  exam_date DATE,
  result_date DATE,
  application_fee_gen INTEGER NOT NULL DEFAULT 0,
  application_fee_reserved INTEGER NOT NULL DEFAULT 0,
  required_docs TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  official_url TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (
    status IN ('upcoming', 'open', 'closing_soon', 'closed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exams_deadline ON public.exams(registration_deadline);
CREATE INDEX idx_exams_status ON public.exams(status);

CREATE TRIGGER trg_exams_updated_at
  BEFORE UPDATE ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. COLLEGES TABLE (NIRF, AICTE, Cutoffs, ROI, TFW & Spot/CLC Vacant Seats)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  short_name TEXT NOT NULL,
  aishe_code TEXT,
  aicte_approved BOOLEAN NOT NULL DEFAULT TRUE,
  nirf_rank INTEGER, -- NULL if unranked
  college_type TEXT NOT NULL CHECK (
    college_type IN ('NIT', 'IIIT', 'GFTI', 'State_Govt', 'State_Autonomous', 'Private_Deemed', 'State_Private')
  ),
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  counselling_authority TEXT NOT NULL, -- JoSAA, CSAB, MP_DTE, BITS, VIT, COMEDK, CUET

  -- Outreach Contacts
  admission_email TEXT,
  admission_phone TEXT,
  website_url TEXT,

  -- Branch, Fees & Cutoffs (Normalized per college-branch row for accurate matching)
  branch_code TEXT NOT NULL, -- CSE, IT, ECE, ME, CE, AI_ML
  branch_name TEXT NOT NULL,
  annual_tuition_fee_inr INTEGER NOT NULL,
  hostel_fee_annual_inr INTEGER NOT NULL DEFAULT 0,
  tfw_seats_available BOOLEAN NOT NULL DEFAULT FALSE,
  mmvy_eligible BOOLEAN NOT NULL DEFAULT FALSE,

  cutoff_year INTEGER NOT NULL DEFAULT 2025,
  opening_rank_gen INTEGER,
  closing_rank_gen INTEGER,
  closing_rank_obc INTEGER,
  closing_rank_sc INTEGER,
  closing_rank_st INTEGER,
  closing_rank_ews INTEGER,
  closing_rank_tfw INTEGER,
  home_state_quota_pct INTEGER DEFAULT 50,

  -- Real Placement & ROI Metrics
  avg_package_lpa NUMERIC(5,2) NOT NULL DEFAULT 0,
  median_package_lpa NUMERIC(5,2) NOT NULL DEFAULT 0,
  highest_package_lpa NUMERIC(5,2) NOT NULL DEFAULT 0,
  placement_rate_pct NUMERIC(5,2) DEFAULT 0,
  roi_score NUMERIC(6,2) GENERATED ALWAYS AS (
    CASE
      WHEN (annual_tuition_fee_inr * 4) > 0
      THEN ROUND(((avg_package_lpa * 100000.0) / (annual_tuition_fee_inr * 4.0)) * 100.0, 2)
      ELSE 0
    END
  ) STORED,

  -- Spot Round / College Level Counselling (CLC) Live Tracker
  vacant_seats_spot_clc INTEGER NOT NULL DEFAULT 0,
  spot_round_notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (short_name, branch_code, cutoff_year)
);

CREATE INDEX idx_colleges_state_branch ON public.colleges(state, branch_code);
CREATE INDEX idx_colleges_closing_gen ON public.colleges(closing_rank_gen);
CREATE INDEX idx_colleges_vacant_clc ON public.colleges(vacant_seats_spot_clc) WHERE vacant_seats_spot_clc > 0;

CREATE TRIGGER trg_colleges_updated_at
  BEFORE UPDATE ON public.colleges
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. APPLICATIONS_AND_EMAILS TABLE (Choice Filling, Exam Tracking & Outreach)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.applications_and_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
  exam_id UUID REFERENCES public.exams(id) ON DELETE SET NULL,

  record_type TEXT NOT NULL CHECK (
    record_type IN ('exam_application', 'counselling_choice', 'college_outreach_email')
  ),
  tier_bucket TEXT CHECK (tier_bucket IN ('dream', 'target', 'backup')),
  choice_priority INTEGER,
  match_probability_pct NUMERIC(5,2) CHECK (match_probability_pct >= 0 AND match_probability_pct <= 100),

  application_status TEXT NOT NULL DEFAULT 'recommended' CHECK (
    application_status IN (
      'recommended', 'draft', 'applied', 'outreach_sent', 'replied', 'admitted', 'closed'
    )
  ),

  -- Autonomous Email Outreach Fields (Agent 4)
  recipient_email TEXT,
  email_subject TEXT,
  email_body TEXT,
  provider_message_id TEXT, -- Resend / Gmail ID for reply threading
  thread_id TEXT,
  sent_at TIMESTAMPTZ,
  reply_received_at TIMESTAMPTZ,
  reply_raw_text TEXT,
  reply_ai_summary JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_apps_student_id ON public.applications_and_emails(student_id);
CREATE INDEX idx_apps_status ON public.applications_and_emails(student_id, application_status);
CREATE INDEX idx_apps_provider_msg ON public.applications_and_emails(provider_message_id);

CREATE TRIGGER trg_apps_updated_at
  BEFORE UPDATE ON public.applications_and_emails
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. AGENT_LOGS TABLE (Full Audit Trail & Live UI Progress for 5 AI Agents)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  run_id UUID NOT NULL DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL CHECK (
    agent_name IN (
      'agent_1_eligibility',
      'agent_2_exam_radar',
      'agent_3_college_roi',
      'agent_4_outreach',
      'agent_5_advisor'
    )
  ),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'running', 'completed', 'failed')
  ),
  llm_provider TEXT NOT NULL DEFAULT 'groq', -- groq | gemini | rule_engine
  model_name TEXT,
  tokens_used INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,

  input_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary_en TEXT,
  summary_hi TEXT,
  error_message TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_agent_logs_student_run ON public.agent_logs(student_id, created_at DESC);
CREATE INDEX idx_agent_logs_run_id ON public.agent_logs(run_id);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications_and_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_logs ENABLE ROW LEVEL SECURITY;

-- Students own their profile
CREATE POLICY "students_select_own" ON public.students
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "students_insert_own" ON public.students
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "students_update_own" ON public.students
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Documents belong to the authenticated student
CREATE POLICY "documents_all_own" ON public.documents
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

-- Exams & Colleges are public read-only catalogs (writes via Service Role only)
CREATE POLICY "exams_public_read" ON public.exams
  FOR SELECT USING (TRUE);
CREATE POLICY "colleges_public_read" ON public.colleges
  FOR SELECT USING (TRUE);

-- Applications & Outreach Emails belong to the student
CREATE POLICY "apps_all_own" ON public.applications_and_emails
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

-- Agent Logs belong to the student
CREATE POLICY "agent_logs_select_own" ON public.agent_logs
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "agent_logs_insert_own" ON public.agent_logs
  FOR INSERT WITH CHECK (auth.uid() = student_id);

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKET FOR DIGILOCKER & MANUAL DOCUMENTS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-documents',
  'student-documents',
  FALSE,
  5242880, -- 5 MB max per PDF/image (Free tier friendly)
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "student_docs_upload_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'student-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "student_docs_read_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'student-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "student_docs_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'student-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 9. SUBMITTED APPLICATIONS & RESULT TRACKER
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.submitted_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sarthi_application_id TEXT NOT NULL,
  student_email TEXT,
  exam_code TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  application_number TEXT NOT NULL,
  result_status TEXT NOT NULL DEFAULT 'Awaiting Result'
    CHECK (result_status IN ('Awaiting Result', 'Qualified', 'Passed', 'Not Qualified')),
  percentile NUMERIC(7,4),
  rank INTEGER,
  next_step_alert TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sarthi_application_id, exam_code)
);

ALTER TABLE public.submitted_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "submitted_apps_public_read_own" ON public.submitted_applications
  FOR SELECT USING (auth.jwt() ->> 'email' = student_email);

-- ============================================================================
-- 10. TWO-WAY AUTONOMOUS COLLEGE COMMUNICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.college_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sarthi_application_id TEXT NOT NULL,
  student_email TEXT,
  college_id TEXT NOT NULL,
  college_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound', 'auto_reply')),
  stage TEXT NOT NULL DEFAULT 'inquiry_sent'
    CHECK (stage IN ('inquiry_sent', 'college_replied', 'offer_ready')),
  subject TEXT NOT NULL,
  message_body TEXT NOT NULL,
  offer_summary TEXT,
  net_payable_fee_inr INTEGER,
  requires_parent_approval BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.college_communications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "college_comms_read_own" ON public.college_communications
  FOR SELECT USING (auth.jwt() ->> 'email' = student_email);
