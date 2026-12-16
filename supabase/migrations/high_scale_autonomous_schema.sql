-- ============================================================================
-- AdmissionSarthi AI — High-Scale Autonomous Agent-to-Agent PostgreSQL Schema
-- Configured for PgBouncer Transaction Pooling, Composite Indexes & Strict RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- AGENT 1 (Verification & Finance): student_profiles & verified_documents
-- Note: Contact details exist exclusively for automated system alerts and
-- self-service workflows (Zero-Manual-Outreach Policy).
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  contact_email TEXT,
  contact_phone TEXT,
  parent_email TEXT,
  parent_phone TEXT,
  gender TEXT CHECK (gender IN ('Female', 'Male', 'Other')),
  category TEXT NOT NULL DEFAULT 'GEN',
  income_slab TEXT NOT NULL DEFAULT '',
  home_state TEXT NOT NULL DEFAULT 'Madhya Pradesh',
  budget_cap TEXT NOT NULL DEFAULT '',
  academic_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  doc_verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    doc_verification_status IN ('pending', 'verified', 'action_required')
  ),
  scholarship_eligibility_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sakhi_shield_active BOOLEAN NOT NULL DEFAULT FALSE,
  dpdp_consent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_student_sarthi
  ON public.student_profiles(student_id, sarthi_id);

CREATE INDEX IF NOT EXISTS idx_student_profiles_sarthi_status
  ON public.student_profiles(sarthi_id, doc_verification_status);

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.verified_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT NOT NULL,
  doc_slot TEXT NOT NULL,
  file_name TEXT NOT NULL,
  doc_verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    doc_verification_status IN ('verified', 'pending', 'mismatch', 'expired', 'invalid_doc')
  ),
  expiry_date DATE,
  renewal_advisory BOOLEAN NOT NULL DEFAULT FALSE,
  extracted_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sarthi_id, doc_slot)
);

CREATE INDEX IF NOT EXISTS idx_verified_docs_student_status
  ON public.verified_documents(student_id, doc_verification_status);

CREATE INDEX IF NOT EXISTS idx_verified_docs_sarthi_status
  ON public.verified_documents(sarthi_id, doc_verification_status);

DROP TRIGGER IF EXISTS trg_verified_documents_updated_at ON public.verified_documents;
CREATE TRIGGER trg_verified_documents_updated_at
  BEFORE UPDATE ON public.verified_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- AGENT 2 (Exam & Auto-Fill): application_pipeline
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.application_pipeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT NOT NULL,
  institute_code TEXT NOT NULL,
  institute_name TEXT NOT NULL,
  branch_code TEXT,
  priority_rank INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'shortlisted' CHECK (
    status IN ('shortlisted', 'agreed', 'skipped', 'submitted', 'locked')
  ),
  autofill_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  outreach_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    outreach_status IN ('pending', 'sent', 'offer_parsed')
  ),
  roll_number TEXT,
  exam_rank_percentile JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sarthi_id, institute_code)
);

CREATE INDEX IF NOT EXISTS idx_app_pipeline_sarthi_status
  ON public.application_pipeline(sarthi_id, status, outreach_status);

CREATE INDEX IF NOT EXISTS idx_app_pipeline_student_status
  ON public.application_pipeline(student_id, status);

DROP TRIGGER IF EXISTS trg_application_pipeline_updated_at ON public.application_pipeline;
CREATE TRIGGER trg_application_pipeline_updated_at
  BEFORE UPDATE ON public.application_pipeline
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- AGENT 3 (Counselling & ROI Strategist): counselling_matrix
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.counselling_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ready' CHECK (
    status IN ('draft', 'ready', 'locked')
  ),
  choice_filling_order_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  round_recommendation TEXT NOT NULL DEFAULT 'Float' CHECK (
    round_recommendation IN ('Freeze', 'Float', 'Slide')
  ),
  budget_fit_net_fee INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_counselling_matrix_student_status
  ON public.counselling_matrix(student_id, status);

CREATE INDEX IF NOT EXISTS idx_counselling_matrix_sarthi_status
  ON public.counselling_matrix(sarthi_id, status);

DROP TRIGGER IF EXISTS trg_counselling_matrix_updated_at ON public.counselling_matrix;
CREATE TRIGGER trg_counselling_matrix_updated_at
  BEFORE UPDATE ON public.counselling_matrix
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- AGENT 4 (Parent Clarity & Admission Closer):
-- student_live_alerts & final_reporting
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_live_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT NOT NULL,
  agent_source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (
    status IN ('unread', 'read', 'actioned')
  ),
  category TEXT NOT NULL DEFAULT 'action_required',
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_hi TEXT NOT NULL,
  action_type TEXT,
  action_target TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_alerts_sarthi_status
  ON public.student_live_alerts(sarthi_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_live_alerts_student_status
  ON public.student_live_alerts(student_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.final_reporting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sarthi_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'seat_locked', 'reported')
  ),
  parent_decision_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reporting_checklist_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  gap_certificate_required BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_final_reporting_student_status
  ON public.final_reporting(student_id, status);

CREATE INDEX IF NOT EXISTS idx_final_reporting_sarthi_status
  ON public.final_reporting(sarthi_id, status);

DROP TRIGGER IF EXISTS trg_final_reporting_updated_at ON public.final_reporting;
CREATE TRIGGER trg_final_reporting_updated_at
  BEFORE UPDATE ON public.final_reporting
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- STRICT ROW-LEVEL SECURITY (RLS) POLICIES ACROSS ALL 4 AGENT STAGES
-- Service-role server workers bypass RLS safely; authenticated students can
-- strictly read/update only their own records (`auth.uid() = student_id`).
-- ============================================================================
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_pipeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counselling_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_live_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_reporting ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sp_own_access" ON public.student_profiles;
CREATE POLICY "sp_own_access" ON public.student_profiles
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "vd_own_access" ON public.verified_documents;
CREATE POLICY "vd_own_access" ON public.verified_documents
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "ap_own_access" ON public.application_pipeline;
CREATE POLICY "ap_own_access" ON public.application_pipeline
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "cm_own_access" ON public.counselling_matrix;
CREATE POLICY "cm_own_access" ON public.counselling_matrix
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "sla_own_access" ON public.student_live_alerts;
CREATE POLICY "sla_own_access" ON public.student_live_alerts
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "fr_own_access" ON public.final_reporting;
CREATE POLICY "fr_own_access" ON public.final_reporting
  FOR ALL USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
