# EduPath AI — System Architecture & Data Flow

## 1. High-Level Architecture (Vercel + Supabase Free-Tier Optimized)

```mermaid
flowchart TD
    UI["Next.js App Router UI (EN / HI Bilingual)<br/>Onboarding • Document Vault • Exam Radar • College ROI • Outreach"]
    API["Next.js Route Handlers (Serverless)<br/>/api/profile • /api/documents/parse • /api/agents/run • /api/outreach/send"]
    Auth["Supabase Auth (Email / Phone / Google)"]
    DB[("Supabase PostgreSQL + RLS<br/>students, documents, exams, colleges,<br/>applications_and_emails, agent_logs")]
    Storage["Supabase Storage<br/>student-documents (Private Bucket)"]
    LLM["Free-Tier LLM Router<br/>Groq Llama-3.3-70B (Primary) + Gemini 2.5 Flash (Fallback)"]
    Email["Email Automation<br/>Resend API / Gmail Webhook"]

    UI --> Auth
    UI --> API
    API --> DB
    API --> Storage
    API --> LLM
    API --> Email
    Email -->|Inbound Reply Webhook| API
```

## 2. 5-Agent Autonomous Workflow

1. **Agent 1 — Profile & Eligibility Analyst (`agent_1_eligibility`)**
   - Reads `students` + verified `documents` (income, domicile, caste, marks).
   - Evaluates eligibility for TFW (Tuition Fee Waiver: family income <= ₹8,00,000), MMVY (MP Mukhyamantri Medhavi Vidyarthi Yojana: >=70% MPBSE or >=85% CBSE/ICSE + JEE rank <= 1.5 Lakh + income <= ₹6 Lakh), Home State Quota, EWS/OBC-NCL/SC/ST, and PCM cutoffs.
   - Writes structured quota tags to `students.eligible_quotas` and logs to `agent_logs`.

2. **Agent 2 — Exam & Deadline Radar (`agent_2_exam_radar`)**
   - Matches `students` state/scores against `exams` table.
   - Computes urgency (`closing_soon` <= 7 days), fee category (Gen vs Reserved/Female), and cross-checks missing documents from `documents`.
   - Upserts `exam_application` trackers in `applications_and_emails`.

3. **Agent 3 — College, ROI & Vacant Seat Predictor (`agent_3_college_roi`)**
   - Filters `colleges` by `preferred_branches`, `max_annual_budget_inr`, `preferred_states`, and `aicte_approved = true`.
   - Computes real ROI = `(avg_package_lpa * 100000) / total_4yr_net_fee` (adjusting for TFW/MMVY).
   - Flags `vacant_seats_spot_clc > 0` for Spot/CLC rounds.

4. **Agent 4 — Autonomous College Outreach Agent (`agent_4_outreach`)**
   - Drafts personalized inquiry emails to `colleges.admission_email` referencing verified student credentials, JEE/12th scores, TFW/MMVY eligibility, and CLC/Spot seat inquiry.
   - Sends via Resend/Gmail API and parses incoming replies into `reply_ai_summary`.

5. **Agent 5 — Chief Admission Advisor (`agent_5_advisor`)**
   - Synthesizes outputs from Agents 1–4.
   - Categorizes recommended choices into **Dream** (<35% probability), **Target** (35–75%), and **Backup** (>75%) choice-filling order in `applications_and_emails` and saves final bilingual guidance in `students.advisor_summary`.
