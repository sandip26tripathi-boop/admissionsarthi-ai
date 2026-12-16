# AdmissionSarthi AI (`admissionsarthi-ai.vercel.app`)

Autonomous Class 12th PCM / JEE Engineering Admission Engine built with **Next.js App Router**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Storage)**, **Upstash Redis**, and a **Multi-Provider AI Failover Router** (`Groq -> Gemini -> OpenRouter`).

- **Theme & UX:** Warm Sandalwood (`#F6F1E7`) & Deep Espresso Brown (`#2C1810`), 100% Free for students, and 100% self-service AI support.
- **Conceptualized & Developed by:** Sandeep K. Tripathi (Senior Educator & Researcher) — `ask.sandeepktripathi@gmail.com` | `+91 9039757766`.

---

## High-Scale Distributed Backend Architecture

1. **Multi-Key AI Load Balancer & Failover (`src/lib/ai-router.ts`):**
   - Round-robin load balancing across comma-separated `GEMINI_API_KEYS`, `GROQ_API_KEYS`, and `OPENROUTER_API_KEYS` pools.
   - Automatic key rotation and cross-provider failover on `429 Rate Limit`, `5xx`, or timeouts.
   - Real-time UTF-8 streaming (`ReadableStream`) on `/api/chat` for low-latency bilingual responses.

2. **Upstash Redis Hot-Cache & Rate Limiting (`src/lib/redis.ts`):**
   - Caches college search lookups (6 hours), exam calendars (1 hour), frequent chatbot answers (2 hours), and student log snapshots (2 minutes) — with automatic in-memory fallback when Redis env vars are unset.
   - Sliding-window rate limiter protecting `/api/chat`, `/api/documents/verify`, and `/api/outreach/send`.

3. **Supabase PgBouncer Pooling, Strict RLS & Autonomous Schema (`src/lib/supabase/server.ts`, `supabase/migrations/high_scale_autonomous_schema.sql`):**
   - Configured for **PgBouncer Transaction Pooling** (`:6543/?pgbouncer=true&connection_limit=1`).
   - Strict RLS (`auth.uid() = student_id`) & composite indexes across all 4 Agent-to-Agent pipeline tables:
     - `student_profiles` & `verified_documents` (Agent 1 — Verification & Finance)
     - `application_pipeline` (Agent 2 — Exam & Auto-Fill)
     - `counselling_matrix` (Agent 3 — Counselling & ROI Strategist)
     - `student_live_alerts` & `final_reporting` (Agent 4 — Parent Clarity & Admission Closer)

4. **Event-Driven Orchestration, Async Queue & Zero-Manual-Outreach (`/api/agents/orchestrate`, `/api/workers/process-queue`, `/admin`):**
   - Idempotent milestone handoffs (`document_uploaded`, `post_gmail_activated`, `agree_proceed_clicked`, `roll_number_submitted`, `seat_locked`) automatically update Supabase state, enqueue email/sync workers, and push plain-language alerts into **"My Live Alerts"**.
   - `/admin` operates strictly under the **Zero-Manual-Outreach Policy**: displays read-only aggregate system health counters and master exam calendar sync only (no CSV phone exports or manual calling).

---

## Environment Setup Checklist (Free-Tier Friendly)

Add the following variables in `.env.local` (local dev) and **Vercel Project Settings -> Environment Variables**:

### Core Database & Auth (Supabase)
- [ ] `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) — Project API URL (`https://<ref>.supabase.co`)
- [ ] `SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) — Public anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — Server-side service role key (never expose to client)
- [ ] `DATABASE_URL` — Supabase **Transaction Pooler** URI (`port 6543` with `?pgbouncer=true&connection_limit=1`)

### Multi-Key AI Failover Pools
- [ ] `GEMINI_API_KEYS` — Comma-separated Google AI Studio keys (`key1,key2,...`)
- [ ] `GROQ_API_KEYS` — Comma-separated Groq Cloud keys (`gsk_1,gsk_2,...`)
- [ ] `OPENROUTER_API_KEYS` — Optional comma-separated OpenRouter keys (`sk-or-1,...`)

### Caching, Rate Limiting & Queueing (Upstash Serverless)
- [ ] `UPSTASH_REDIS_REST_URL` — Upstash Redis REST endpoint
- [ ] `UPSTASH_REDIS_REST_TOKEN` — Upstash Redis REST token
- [ ] `QSTASH_TOKEN` — *(Optional)* Upstash QStash token for durable retries
- [ ] `CRON_SECRET` — *(Optional)* Bearer secret for `/api/workers/process-queue` Vercel Cron

### Outreach & Public Config
- [ ] `GOOGLE_SCRIPT_EMAIL_WEBHOOK_URL` — Google Apps Script Web App `/exec` URL for instant free student milestone & Live Alert emails
- [ ] `GOOGLE_SCRIPT_WEBHOOK_SECRET` — Shared secret validated by Google Apps Script webhook
- [ ] `RESEND_API_KEY` — Resend API key for automated college scholarship emails
- [ ] `NEXT_PUBLIC_APP_URL` — Public site URL (`https://admissionsarthi-ai.vercel.app`)

---

## Database Setup Commands

Run inside the **Supabase SQL Editor** in order:
1. [`supabase/schema.sql`](./supabase/schema.sql)
2. [`supabase/migrations/high_scale_indexes.sql`](./supabase/migrations/high_scale_indexes.sql)
3. [`supabase/migrations/high_scale_autonomous_schema.sql`](./supabase/migrations/high_scale_autonomous_schema.sql)
