import { getServerEnv } from "@/lib/env";
import { cacheDel, cacheGet, cacheSet } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { generateTextWithFailover } from "@/lib/ai-router";
import { sendGoogleScriptStudentEmail } from "@/lib/email-webhook";
import { appendAgentLog, recordCollegeCommunication } from "@/lib/lead-store";

export type BackgroundJobType =
  | "outbound_college_email"
  | "inbound_reply_parse"
  | "choice_list_export"
  | "bulk_alert_sync"
  | "student_email_alert";

export interface QueuedJob {
  id: string;
  jobKey: string;
  jobType: BackgroundJobType;
  payload: Record<string, unknown>;
  status: "queued" | "processing" | "completed" | "failed";
  attempts: number;
  createdAt: string;
  processedAt?: string;
}

const globalForQueue = globalThis as unknown as {
  __sarthiJobQueue?: QueuedJob[];
};

function getMemoryQueue(): QueuedJob[] {
  if (!globalForQueue.__sarthiJobQueue) {
    globalForQueue.__sarthiJobQueue = [];
  }
  return globalForQueue.__sarthiJobQueue;
}

async function executeJob(job: QueuedJob): Promise<{ ok: boolean; detail: string }> {
  const { resendApiKey, resendFromEmail } = getServerEnv();

  if (job.jobType === "outbound_college_email") {
    const p = job.payload as {
      sarthiApplicationId?: string;
      studentName?: string;
      studentEmail?: string;
      collegeId?: string;
      collegeName?: string;
      recipientEmails?: string[];
      subject?: string;
      textBody?: string;
    };

    const recipients = p.recipientEmails ?? [];
    let emailMode = "logged_outreach";
    if (resendApiKey && !resendApiKey.includes("your_") && recipients.length > 0) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(5000),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: resendFromEmail,
            to: recipients,
            reply_to: resendFromEmail.includes("@")
              ? resendFromEmail.replace(
                  "@",
                  `+${(p.sarthiApplicationId || "sarthi").toLowerCase()}@`
                )
              : undefined,
            subject:
              p.subject ||
              `[${p.sarthiApplicationId || "SARTHI"}] Scholarship & Fee-Waiver Inquiry`,
            text: p.textBody || "Verified AdmissionSarthi candidate profile attached.",
          }),
        });
        if (res.ok) emailMode = "live_resend";
      } catch {
        emailMode = "queued_retry";
      }
    }

    await recordCollegeCommunication({
      id: `comm-job-${Date.now()}`,
      sarthi_application_id: p.sarthiApplicationId || "SARTHI",
      student_email: p.studentEmail,
      college_id: p.collegeId || "college",
      college_name: p.collegeName || "Admissions Office",
      recipient_email: recipients[0] || "admissions@college.edu.in",
      direction: "outbound",
      stage: "inquiry_sent",
      subject: p.subject || "Admission & Scholarship Inquiry",
      message_body: p.textBody || "",
      requires_parent_approval: false,
      created_at: new Date().toISOString(),
    });

    return { ok: true, detail: `Dispatched (${emailMode}) to ${recipients.join(", ")}` };
  }

  if (job.jobType === "inbound_reply_parse") {
    const p = job.payload as {
      sarthiApplicationId?: string;
      collegeName?: string;
      textBody?: string;
    };
    const ai = await generateTextWithFailover({
      systemPrompt:
        "Summarize this college admission office email in 1 plain English sentence focusing on fee waiver or provisional offer status.",
      userPrompt: p.textBody || "Provisional reply received.",
      maxTokens: 90,
      timeoutMs: 4500,
    });
    if (ai?.text) {
      await appendAgentLog(
        p.sarthiApplicationId || "SARTHI",
        p.collegeName || "College",
        "Queue Worker — Reply Parser",
        ai.text
      );
    }
    return { ok: true, detail: ai?.text ? `Parsed via ${ai.provider}` : "Logged reply" };
  }

  if (job.jobType === "choice_list_export") {
    const p = job.payload as {
      sarthiApplicationId?: string;
      studentName?: string;
      count?: number;
    };
    await cacheDel(`alerts:${p.sarthiApplicationId || ""}`);
    await appendAgentLog(
      p.sarthiApplicationId || "SARTHI",
      p.studentName || "Student",
      "Queue Worker — Choice Export",
      `Archived preference sheet snapshot (${p.count ?? 0} choices) asynchronously.`
    );
    return { ok: true, detail: "Choice export archived" };
  }

  if (job.jobType === "bulk_alert_sync") {
    const p = job.payload as {
      updatedExamCode?: string;
      studentRecipients?: Array<{ email: string; name: string }>;
      alertSubject?: string;
      alertMessage?: string;
    };
    await cacheDel("exam:calendar:v1");
    await cacheDel("colleges:catalog:v1");
    await appendAgentLog(
      "SYSTEM",
      "All Active Students",
      "Queue Worker — Bulk Alert Sync",
      `Invalidated hot caches & synced alerts for ${p.updatedExamCode || "all exams"}.`
    );

    if (Array.isArray(p.studentRecipients) && p.studentRecipients.length > 0) {
      await Promise.allSettled(
        p.studentRecipients.map((recipient) =>
          sendGoogleScriptStudentEmail({
            email: recipient.email,
            name: recipient.name,
            subject:
              p.alertSubject ||
              `[AdmissionSarthi AI] Exam & Counselling Schedule Update (${
                p.updatedExamCode || "Live Alert"
              })`,
            message:
              p.alertMessage ||
              `Your exam/counselling deadline schedule (${
                p.updatedExamCode || "Master Calendar"
              }) was updated. Log in to review open deadlines and auto-filled drafts.`,
          })
        )
      );
    }

    return { ok: true, detail: "Hot caches invalidated & alerts synced" };
  }

  if (job.jobType === "student_email_alert") {
    const p = job.payload as {
      sarthiApplicationId?: string;
      email?: string;
      name?: string;
      subject?: string;
      message?: string;
    };
    const delivery = await sendGoogleScriptStudentEmail({
      email: p.email ?? "",
      name: p.name ?? "Student",
      subject:
        p.subject ||
        `[AdmissionSarthi AI • ${p.sarthiApplicationId || "Alert"}] Live Admission Update`,
      message:
        p.message ||
        "You have a new update in your AdmissionSarthi AI My Live Alerts drawer.",
    });
    return {
      ok: true,
      detail: `Student email webhook status: ${delivery.status} (${p.email || "no-email"})`,
    };
  }

  return { ok: true, detail: "No-op" };
}

/**
 * Enqueues a background task idempotently.
 * Publishes to Upstash QStash when configured, logs to Supabase `background_jobs`,
 * and dispatches non-blocking execution when running without an external worker.
 */
export async function enqueueBackgroundJob(params: {
  jobKey: string;
  jobType: BackgroundJobType;
  payload: Record<string, unknown>;
  runImmediatelyNonBlocking?: boolean;
}): Promise<{ enqueued: boolean; deduplicated: boolean; jobId: string }> {
  const dedupeKey = `job:dedupe:${params.jobKey}`;
  const alreadySeen = await cacheGet<string>(dedupeKey);
  if (alreadySeen) {
    return { enqueued: false, deduplicated: true, jobId: alreadySeen };
  }

  const job: QueuedJob = {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobKey: params.jobKey,
    jobType: params.jobType,
    payload: params.payload,
    status: "queued",
    attempts: 0,
    createdAt: new Date().toISOString(),
  };

  // Dedupe identical jobs for 5 minutes across high concurrency bursts
  await cacheSet(dedupeKey, job.id, 300);

  const queue = getMemoryQueue();
  queue.unshift(job);
  if (queue.length > 500) queue.pop();

  const admin = createSupabaseAdminClient();
  if (admin) {
    Promise.resolve(
      admin.from("background_jobs").upsert(
        {
          job_key: job.jobKey,
          job_type: job.jobType,
          payload: job.payload,
          status: "queued",
          attempts: 0,
        },
        { onConflict: "job_key" }
      )
    ).catch(() => null);
  }

  const { qstashToken, appUrl } = getServerEnv();
  if (qstashToken && !qstashToken.includes("your_")) {
    fetch(
      `https://qstash.upstash.io/v2/publish/${encodeURIComponent(
        `${appUrl}/api/workers/process-queue`
      )}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${qstashToken}`,
          "Content-Type": "application/json",
          "Upstash-Retries": "3",
        },
        body: JSON.stringify(job),
      }
    ).catch(() => null);
  } else if (params.runImmediatelyNonBlocking !== false) {
    // Non-blocking background microtask so HTTP response returns immediately
    void (async () => {
      job.status = "processing";
      job.attempts += 1;
      try {
        await executeJob(job);
        job.status = "completed";
        job.processedAt = new Date().toISOString();
      } catch {
        job.status = "failed";
      }
    })();
  }

  return { enqueued: true, deduplicated: false, jobId: job.id };
}

/**
 * Processes pending jobs in memory & Supabase `background_jobs` idempotently.
 */
export async function processQueuedJobs(
  singleJob?: QueuedJob
): Promise<{ processed: number; results: Array<{ jobKey: string; detail: string }> }> {
  const results: Array<{ jobKey: string; detail: string }> = [];
  const admin = createSupabaseAdminClient();

  if (singleJob?.jobKey && singleJob?.jobType) {
    const out = await executeJob(singleJob);
    results.push({ jobKey: singleJob.jobKey, detail: out.detail });
    if (admin) {
      Promise.resolve(
        admin
          .from("background_jobs")
          .update({
            status: "completed",
            attempts: (singleJob.attempts ?? 0) + 1,
            processed_at: new Date().toISOString(),
          })
          .eq("job_key", singleJob.jobKey)
      ).catch(() => null);
    }
    return { processed: 1, results };
  }

  // Drain pending memory queue
  const queue = getMemoryQueue();
  for (const job of queue) {
    if (job.status === "queued" || (job.status === "failed" && job.attempts < 3)) {
      job.status = "processing";
      job.attempts += 1;
      try {
        const out = await executeJob(job);
        job.status = "completed";
        job.processedAt = new Date().toISOString();
        results.push({ jobKey: job.jobKey, detail: out.detail });
      } catch {
        job.status = "failed";
      }
    }
  }

  // Drain persisted Supabase background_jobs rows (multi-instance coordination)
  if (admin) {
    try {
      const { data } = await admin
        .from("background_jobs")
        .select("*")
        .in("status", ["queued", "failed"])
        .lt("attempts", 3)
        .order("created_at", { ascending: true })
        .limit(20);

      if (data && data.length > 0) {
        for (const row of data as Array<Record<string, unknown>>) {
          const dbJob: QueuedJob = {
            id: String(row.id),
            jobKey: String(row.job_key),
            jobType: row.job_type as BackgroundJobType,
            payload: (row.payload as Record<string, unknown>) ?? {},
            status: "processing",
            attempts: Number(row.attempts ?? 0) + 1,
            createdAt: String(row.created_at ?? new Date().toISOString()),
          };
          const out = await executeJob(dbJob);
          results.push({ jobKey: dbJob.jobKey, detail: out.detail });
          await admin
            .from("background_jobs")
            .update({
              status: "completed",
              attempts: dbJob.attempts,
              processed_at: new Date().toISOString(),
            })
            .eq("id", dbJob.id);
        }
      }
    } catch {
      // Table may not exist yet prior to migration
    }
  }

  return { processed: results.length, results };
}
