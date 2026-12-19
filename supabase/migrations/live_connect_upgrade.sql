-- ==============================================================================
-- AdmissionSarthi AI — Live Connect Schema & Security Migration (Fully Idempotent)
-- Safe to run on both fresh databases and existing databases with older columns.
-- ==============================================================================

-- 1. public.colleges
CREATE TABLE IF NOT EXISTS public.colleges (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL DEFAULT '',
  name_hi TEXT,
  short_name TEXT,
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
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
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_hi TEXT,
  ADD COLUMN IF NOT EXISTS short_name TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS reporting_date TEXT,
  ADD COLUMN IF NOT EXISTS college_type TEXT DEFAULT 'State_Autonomous',
  ADD COLUMN IF NOT EXISTS nirf_rank INTEGER,
  ADD COLUMN IF NOT EXISTS aicte_approved BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS counselling_authority TEXT,
  ADD COLUMN IF NOT EXISTS counselling_fee_inr INTEGER DEFAULT 1500,
  ADD COLUMN IF NOT EXISTS annual_tuition_fee_inr INTEGER DEFAULT 100000,
  ADD COLUMN IF NOT EXISTS hostel_fee_annual_inr INTEGER DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS tfw_seats_available BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS mmvy_eligible BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS nirf_median_package_lpa NUMERIC(5,2) DEFAULT 6.0,
  ADD COLUMN IF NOT EXISTS highest_package_lpa NUMERIC(5,2) DEFAULT 18.0,
  ADD COLUMN IF NOT EXISTS three_year_placement_pct INTEGER DEFAULT 80,
  ADD COLUMN IF NOT EXISTS vacant_seats_spot_clc INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS admission_email TEXT,
  ADD COLUMN IF NOT EXISTS nodal_officer_name TEXT,
  ADD COLUMN IF NOT EXISTS nodal_officer_phone TEXT,
  ADD COLUMN IF NOT EXISTS campus_image_url TEXT,
  ADD COLUMN IF NOT EXISTS official_url TEXT,
  ADD COLUMN IF NOT EXISTS official_website TEXT,
  ADD COLUMN IF NOT EXISTS anti_ragging_url TEXT DEFAULT 'https://www.antiragging.in/',
  ADD COLUMN IF NOT EXISTS safety_score NUMERIC(3,2) DEFAULT 4.6,
  ADD COLUMN IF NOT EXISTS girls_hostel_available BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS girls_special_features JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS nba_naac_accreditation TEXT,
  ADD COLUMN IF NOT EXISTS installment_support BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS low_upfront_scholarship_support BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS pm_vidyalaxmi_eligible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS first_day_reporting_deposit_inr INTEGER,
  ADD COLUMN IF NOT EXISTS women_only BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS campus_safety_index TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. public.college_cutoffs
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

ALTER TABLE public.college_cutoffs
  ADD COLUMN IF NOT EXISTS college_id TEXT,
  ADD COLUMN IF NOT EXISTS exam_name TEXT DEFAULT 'JEE Main',
  ADD COLUMN IF NOT EXISTS branch_code TEXT DEFAULT 'CSE',
  ADD COLUMN IF NOT EXISTS branch_name TEXT DEFAULT 'Computer Science & Engineering',
  ADD COLUMN IF NOT EXISTS quota TEXT DEFAULT 'All India',
  ADD COLUMN IF NOT EXISTS opening_rank_3yr INTEGER DEFAULT 10000,
  ADD COLUMN IF NOT EXISTS closing_rank_gen INTEGER DEFAULT 80000,
  ADD COLUMN IF NOT EXISTS closing_rank_obc INTEGER DEFAULT 95000,
  ADD COLUMN IF NOT EXISTS closing_rank_sc INTEGER DEFAULT 220000,
  ADD COLUMN IF NOT EXISTS closing_rank_st INTEGER DEFAULT 320000,
  ADD COLUMN IF NOT EXISTS closing_rank_ews INTEGER DEFAULT 88000,
  ADD COLUMN IF NOT EXISTS closing_rank_tfw INTEGER DEFAULT 60000,
  ADD COLUMN IF NOT EXISTS academic_year TEXT DEFAULT '2026-27',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 3. public.scholarships
CREATE TABLE IF NOT EXISTS public.scholarships (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL DEFAULT '',
  name_hi TEXT,
  provider TEXT NOT NULL DEFAULT '',
  benefit_amount_en TEXT NOT NULL DEFAULT '',
  benefit_amount_hi TEXT,
  annual_benefit_inr INTEGER NOT NULL DEFAULT 50000,
  deadline_date TEXT NOT NULL DEFAULT '',
  eligible_gender TEXT NOT NULL DEFAULT 'All',
  eligible_categories JSONB NOT NULL DEFAULT '["GEN","OBC","EWS","SC","ST"]'::jsonb,
  eligible_states JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
  max_family_income_inr INTEGER NOT NULL DEFAULT 800000,
  official_url TEXT NOT NULL DEFAULT '',
  notes_en TEXT,
  notes_hi TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.scholarships
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_hi TEXT,
  ADD COLUMN IF NOT EXISTS provider TEXT,
  ADD COLUMN IF NOT EXISTS benefit_amount_en TEXT,
  ADD COLUMN IF NOT EXISTS benefit_amount_hi TEXT,
  ADD COLUMN IF NOT EXISTS annual_benefit_inr INTEGER DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS deadline_date TEXT,
  ADD COLUMN IF NOT EXISTS eligible_gender TEXT DEFAULT 'All',
  ADD COLUMN IF NOT EXISTS eligible_categories JSONB DEFAULT '["GEN","OBC","EWS","SC","ST"]'::jsonb,
  ADD COLUMN IF NOT EXISTS eligible_states JSONB DEFAULT '["ALL"]'::jsonb,
  ADD COLUMN IF NOT EXISTS max_family_income_inr INTEGER DEFAULT 800000,
  ADD COLUMN IF NOT EXISTS official_url TEXT,
  ADD COLUMN IF NOT EXISTS notes_en TEXT,
  ADD COLUMN IF NOT EXISTS notes_hi TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 4. public.student_profiles
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  firebase_uid TEXT UNIQUE,
  sarthi_id TEXT UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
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
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS sarthi_id TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS gender TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS home_state TEXT,
  ADD COLUMN IF NOT EXISTS income_slab TEXT,
  ADD COLUMN IF NOT EXISTS annual_family_income_inr INTEGER,
  ADD COLUMN IF NOT EXISTS exam_name TEXT DEFAULT 'JEE Main',
  ADD COLUMN IF NOT EXISTS crl_rank INTEGER,
  ADD COLUMN IF NOT EXISTS annual_budget INTEGER,
  ADD COLUMN IF NOT EXISTS preferred_branches JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 5. public.saved_reports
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

ALTER TABLE public.saved_reports
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS sarthi_id TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS exam_name TEXT,
  ADD COLUMN IF NOT EXISTS crl_rank INTEGER,
  ADD COLUMN IF NOT EXISTS recommendations_json JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS scholarships_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ai_summary TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 6. Indexes (created AFTER all ALTER TABLE ADD COLUMN statements)
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_profiles_firebase_uid
  ON public.student_profiles(firebase_uid)
  WHERE firebase_uid IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_saved_reports_firebase_uid_created
  ON public.saved_reports(firebase_uid, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_college_cutoffs_college_id
  ON public.college_cutoffs(college_id, branch_code);

-- 7. Row-Level Security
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
```
