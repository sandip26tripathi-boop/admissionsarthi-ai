# AdmissionSarthi AI (`admissionsarthi-ai.vercel.app`)

Autonomous Class 12th PCM / JEE Engineering Admission Engine built with **Next.js App Router**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Storage)**, **Upstash Redis**, and a **Multi-Provider AI Failover Router** (`Groq -> Gemini -> OpenRouter`).

- **Theme & UX:** Warm Sandalwood (`#F6F1E7`) & Deep Espresso Brown (`#2C1810`), 100% self-service AI support, single all-inclusive **₹299 one-time plan** (testing preview waiver toggle via `NEXT_PUBLIC_ENABLE_PAYMENT=false`).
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

3. **Supabase PgBouncer Pooling & Composite Indexes (`src/lib/supabase/server.ts`, `supabase/migrations/high_scale_indexes.sql`):**
   - Configured for **PgBouncer Transaction Pooling** (`:6543/?pgbouncer=true&connection_limit=1`).
   - Composite indexes on `students(user_id, sarthi_id)`, `shortlists(student_id, status)`, `agent_logs(student_id, created_at DESC)`, `college_communications(sarthi_id, created_at DESC)`, and `background_jobs(status, created_at)`.

4. **Asynchronous Background Queue (`/api/workers/process-queue`, `src/lib/job-queue.ts`):**
   - Offloads `outbound_college_email`, `inbound_reply_parse`, `choice_list_export`, and `bulk_alert_sync` into idempotent queued jobs triggered via Upstash QStash, Vercel Cron (`vercel.json`), or non-blocking async execution.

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

### Payments, Outreach & Public Config
- [ ] `NEXT_PUBLIC_ENABLE_PAYMENT` — Keep `false` during testing waiver; flip to `true` for live ₹299 Razorpay/UPI checkout
- [ ] `NEXT_PUBLIC_SERVICE_FEE_INR` — Default `299`
- [ ] `RESEND_API_KEY` — Resend API key for automated college scholarship emails

---

## Database Setup Commands

Run inside the **Supabase SQL Editor** in order:
1. [`supabase/schema.sql`](./supabase/schema.sql)
2. [`supabase/migrations/high_scale_indexes.sql`](./supabase/migrations/high_scale_indexes.sql)
