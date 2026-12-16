-- ============================================================================
-- AdmissionSarthi AI — High-Scale Concurrency Indexes & Job Queue Migration
-- Compatible with Supabase PostgreSQL + PgBouncer Transaction Pooling
-- ============================================================================

-- 1. Align composite lookup keys cleanly on existing & upgraded databases
ALTER TABLE IF EXISTS public.students
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS sarthi_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_students_email_unique
  ON public.students(email)
  WHERE email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_students_user_sarthi
  ON public.students(user_id, sarthi_id);

CREATE INDEX IF NOT EXISTS idx_students_sarthi_id
  ON public.students(sarthi_id)
  WHERE sarthi_id IS NOT NULL;

-- 2. Shortlists table & high-speed status composite index
CREATE TABLE IF NOT EXISTS public.shortlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  sarthi_id TEXT,
  college_id TEXT NOT NULL,
  college_name TEXT NOT NULL,
  branch_code TEXT NOT NULL,
  priority_rank INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'shortlisted' CHECK (
    status IN ('shortlisted', 'agreed', 'skipped', 'locked')
  ),
  net_annual_fee_inr INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, college_id, branch_code)
);

CREATE INDEX IF NOT EXISTS idx_shortlists_student_status
  ON public.shortlists(student_id, status);

CREATE INDEX IF NOT EXISTS idx_applications_student_status
  ON public.applications_and_emails(student_id, application_status);

-- 3. Agent logs composite lookup index for sub-100ms dashboard & alert fetches
CREATE INDEX IF NOT EXISTS idx_agent_logs_student_created
  ON public.agent_logs(student_id, created_at DESC);

-- 4. Two-way college outreach communications lookup by sarthi_id & created_at
ALTER TABLE IF EXISTS public.college_communications
  ADD COLUMN IF NOT EXISTS sarthi_id TEXT GENERATED ALWAYS AS (sarthi_application_id) STORED;

CREATE INDEX IF NOT EXISTS idx_college_comms_sarthi_id
  ON public.college_communications(sarthi_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_college_comms_app_stage
  ON public.college_communications(sarthi_application_id, stage, created_at DESC);

-- 5. Submitted exam applications lookup index
CREATE INDEX IF NOT EXISTS idx_submitted_apps_sarthi_id
  ON public.submitted_applications(sarthi_application_id, exam_code);

-- 6. Idempotent Asynchronous Background Job Queue Table
CREATE TABLE IF NOT EXISTS public.background_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_key TEXT UNIQUE NOT NULL,
  job_type TEXT NOT NULL CHECK (
    job_type IN (
      'outbound_college_email',
      'inbound_reply_parse',
      'choice_list_export',
      'bulk_alert_sync',
      'student_email_alert'
    )
  ),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'processing', 'completed', 'failed')
  ),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_background_jobs_status_created
  ON public.background_jobs(status, created_at ASC)
  WHERE status IN ('queued', 'failed');
