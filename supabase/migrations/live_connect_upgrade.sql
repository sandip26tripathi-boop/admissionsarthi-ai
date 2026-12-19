-- ==============================================================================
-- AdmissionSarthi AI — Live Connect Schema & Security Migration
-- Idempotent SQL for public.colleges, public.college_cutoffs,
-- public.scholarships, public.student_profiles, and public.saved_reports
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.colleges (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_hi TEXT,
  short_name TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  address TEXT,
  reporting_date TEXT,
  college_type TEXT NOT NULL DEFAULT 'State_Autonomous',
  nirf_rank INTEGER,
  aicte_approved BOOLEAN NOT NULL DEFAULT true,
  counselling_authority TEXT,
  counselling_fee_inr INTEGER DEFAULT 1500,
  annual_tuition_fee_inr INTEGER NOT NULL DEFAULT 100000,
  hostel_fee_annual_inr INTEGER NOT NULL DEFAULT 50000,
  tfw_seats_available BOOLEAN DEFAULT true,
  mmvy_eligible BOOLEAN DEFAULT false,
  nirf_median_package_lpa NUMERIC(5,2) DEFAULT 6.0,
  highest_package_lpa NUMERIC(5,2) DEFAULT 18.0,
  three_year_placement_pct INTEGER DEFAULT 80,
  vacant_seats_spot_clc INTEGER DEFAULT 0,
  admission_email TEXT,
  nodal_officer_name TEXT,
  nodal_officer_phone TEXT,
  campus_image_url TEXT,
  official_url TEXT,
  official_website TEXT,
  anti_ragging_url TEXT DEFAULT 'https://www.antiragging.in/',
  safety_score NUMERIC(3,2) DEFAULT 4.6,
  girls_hostel_available BOOLEAN DEFAULT true,
  girls_special_features JSONB DEFAULT '[]'::jsonb,
  nba_naac_accreditation TEXT,
  installment_support BOOLEAN DEFAULT true,
  low_upfront_scholarship_support BOOLEAN DEFAULT false,
  pm_vidyalaxmi_eligible BOOLEAN DEFAULT true,
  first_day_reporting_deposit_inr INTEGER,
  women_only BOOLEAN DEFAULT false,
  campus_safety_index TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.colleges
  ADD COLUMN IF NOT EXISTS official_website TEXT,
  ADD COLUMN IF NOT EXISTS anti_ragging_url TEXT DEFAULT 'https://www.antiragging.in/',
  ADD COLUMN IF NOT EXISTS safety_score NUMERIC(3,2) DEFAULT 4.6,
  ADD COLUMN IF NOT EXISTS girls_hostel_available BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS girls_special_features JSONB DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.college_cutoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id TEXT NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  exam_name TEXT NOT NULL DEFAULT 'JEE Main',
  branch_code TEXT NOT NULL DEFAULT 'CSE',
  branch_name TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
  quota TEXT NOT NULL DEFAULT 'All India',
  opening_rank_3yr INTEGER DEFAULT 10000,
  closing_rank_gen INTEGER NOT NULL DEFAULT 80000,
  closing_rank_obc INTEGER NOT NULL DEFAULT 95000,
  closing_rank_sc INTEGER NOT NULL DEFAULT 220000,
  closing_rank_st INTEGER NOT NULL DEFAULT 320000,
  closing_rank_ews INTEGER NOT NULL DEFAULT 88000,
  closing_rank_tfw INTEGER NOT NULL DEFAULT 60000,
  academic_year TEXT DEFAULT '2026-27',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.scholarships (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_hi TEXT,
  provider TEXT NOT NULL,
  benefit_amount_en TEXT NOT NULL,
  benefit_amount_hi TEXT,
  annual_benefit_inr INTEGER NOT NULL DEFAULT 50000,
  deadline_date TEXT NOT NULL,
  eligible_gender TEXT NOT NULL DEFAULT 'All',
  eligible_categories JSONB NOT NULL DEFAULT '["GEN","OBC","EWS","SC","ST"]'::jsonb,
  eligible_states JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
  max_family_income_inr INTEGER NOT NULL DEFAULT 800000,
  official_url TEXT NOT NULL,
  notes_en TEXT,
  notes_hi TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  firebase_uid TEXT UNIQUE,
  sarthi_id TEXT UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  gender TEXT,
  category TEXT,
  home_state TEXT,
  income_slab TEXT,
  annual_family_income_inr INTEGER,
  exam_name TEXT DEFAULT 'JEE Main',
  crl_rank INTEGER,
  annual_budget INTEGER,
  preferred_branches JSONB DEFAULT '[]'::jsonb,
  telegram_chat_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS exam_name TEXT DEFAULT 'JEE Main',
  ADD COLUMN IF NOT EXISTS crl_rank INTEGER,
  ADD COLUMN IF NOT EXISTS annual_budget INTEGER,
  ADD COLUMN IF NOT EXISTS preferred_branches JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_profiles_firebase_uid
  ON public.student_profiles(firebase_uid)
  WHERE firebase_uid IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.saved_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT NOT NULL,
  sarthi_id TEXT,
  email TEXT,
  full_name TEXT,
  exam_name TEXT,
  crl_rank INTEGER,
  recommendations_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  scholarships_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_reports_firebase_uid_created
  ON public.saved_reports(firebase_uid, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_college_cutoffs_college_id
  ON public.college_cutoffs(college_id, branch_code);

ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.college_cutoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_reports ENABLE ROW LEVEL SECURITY;

-- Public read access for reference catalog tables only
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'colleges' AND policyname = 'Public read colleges'
  ) THEN
    CREATE POLICY "Public read colleges" ON public.colleges FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'college_cutoffs' AND policyname = 'Public read college_cutoffs'
  ) THEN
    CREATE POLICY "Public read college_cutoffs" ON public.college_cutoffs FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'scholarships' AND policyname = 'Public read scholarships'
  ) THEN
    CREATE POLICY "Public read scholarships" ON public.scholarships FOR SELECT USING (true);
  END IF;
END $$;
