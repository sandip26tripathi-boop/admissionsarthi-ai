import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { getExamCalendarStore } from "@/lib/lead-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { escapeTelegramHtml, sendTelegramAlert } from "@/lib/telegram";
import {
  enqueueBackgroundJob,
  processQueuedJobs,
  QueuedJob,
  BackgroundJobType,
} from "@/lib/job-queue";

const REMINDER_WINDOWS_DAYS = new Set([7, 3, 1]);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface StudentTelegramRow {
  firebase_uid: string | null;
  sarthi_id: string | null;
  full_name: string | null;
  exam_name: string | null;
  telegram_chat_id: string | null;
}

interface DeadlineAlertSummary {
  checked: number;
  sent: number;
  skipped: number;
  failed: number;
}

function daysUntilUtc(deadlineIso: string, todayUtcMs: number): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadlineIso)) return null;
  const targetMs = Date.parse(`${deadlineIso}T00:00:00.000Z`);
  if (!Number.isFinite(targetMs)) return null;
  return Math.round((targetMs - todayUtcMs) / MS_PER_DAY);
}

async function runDailyTelegramDeadlineCheck(): Promise<DeadlineAlertSummary> {
  const summary: DeadlineAlertSummary = {
    checked: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
  };

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return summary;
    }

    const now = new Date();
    const todayUtcMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );

    const calendar = getExamCalendarStore();
    const matchingExams = calendar
      .map((exam) => ({
        exam,
        daysLeft: daysUntilUtc(exam.registration_deadline, todayUtcMs),
      }))
      .filter(
        (item): item is { exam: (typeof calendar)[number]; daysLeft: number } =>
          item.daysLeft !== null && REMINDER_WINDOWS_DAYS.has(item.daysLeft)
      );

    if (matchingExams.length === 0) {
      return summary;
    }

    const { data: students, error: studentsErr } = await admin
      .from("student_profiles")
      .select("firebase_uid, sarthi_id, full_name, exam_name, telegram_chat_id")
      .not("telegram_chat_id", "is", null)
      .neq("telegram_chat_id", "")
      .limit(200);

    if (studentsErr) {
      console.error(
        "[Cron:TelegramDeadlines] Failed to query student_profiles:",
        studentsErr.message
      );
      return summary;
    }

    const { data: completedJobs, error: jobsErr } = await admin
      .from("background_jobs")
      .select("job_key")
      .eq("status", "completed")
      .like("job_key", "tg_deadline:%");

    if (jobsErr) {
      console.error(
        "[Cron:TelegramDeadlines] Failed to pre-fetch completed dedupe keys:",
        jobsErr.message
      );
      return summary;
    }

    const sentKeys = new Set<string>(
      (completedJobs ?? [])
        .map((row) => String((row as { job_key?: string }).job_key ?? ""))
        .filter(Boolean)
    );

    const rows = (students ?? []) as StudentTelegramRow[];
    for (const student of rows) {
      const chatId = student.telegram_chat_id?.trim() ?? "";
      if (!chatId) continue;

      const studentKey = (
        student.firebase_uid ||
        student.sarthi_id ||
        chatId
      ).trim();
      const studentName = student.full_name?.trim() || "Student";

      for (const { exam, daysLeft } of matchingExams) {
        summary.checked += 1;
        const dedupeKey = `tg_deadline:${studentKey}:${exam.code}:${exam.registration_deadline}:d${daysLeft}`;

        if (sentKeys.has(dedupeKey)) {
          summary.skipped += 1;
          continue;
        }

        const dayWord = daysLeft === 1 ? "day" : "days";
        const message = [
          `<b>⏰ AdmissionSarthi AI — Exam Deadline Reminder</b>`,
          `Namaste ${escapeTelegramHtml(studentName)},`,
          ``,
          `<b>${escapeTelegramHtml(exam.name_en)}</b> registration closes in <b>${daysLeft} ${dayWord}</b> (<b>${escapeTelegramHtml(
            exam.registration_deadline
          )}</b>).`,
          exam.official_url
            ? `Official Portal: ${escapeTelegramHtml(exam.official_url)}`
            : "",
          ``,
          `Please verify final dates and submit on the official portal directly.`,
        ]
          .filter(Boolean)
          .join("\n");

        const result = await sendTelegramAlert({
          chatId,
          message,
        });

        if (result.sent) {
          const { error: upsertErr } = await admin
            .from("background_jobs")
            .upsert(
              {
                job_key: dedupeKey,
                job_type: "telegram_deadline_alert",
                status: "completed",
                attempts: 1,
                payload: {
                  studentKey,
                  examCode: exam.code,
                  deadline: exam.registration_deadline,
                  daysLeft,
                  sentAt: new Date().toISOString(),
                },
              },
              { onConflict: "job_key" }
            );

          if (upsertErr) {
            console.error(
              "[Cron:TelegramDeadlines] Failed to persist dedupe key:",
              dedupeKey,
              upsertErr.message
            );
          } else {
            sentKeys.add(dedupeKey);
          }
          summary.sent += 1;
        } else {
          console.error("[Cron:TelegramDeadlines] Failed to send alert:", {
            dedupeKey,
            status: result.status,
            detail: result.detail,
          });
          summary.failed += 1;
        }
      }
    }
  } catch (err) {
    console.error("[Cron:TelegramDeadlines] Unexpected error:", err);
  }

  return summary;
}

function isAuthorizedWorkerCall(req: NextRequest): boolean {
  const { cronSecret } = getServerEnv();
  if (!cronSecret) return false;

  const auth = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;
  const authBuf = Buffer.from(auth, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (authBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(authBuf, expectedBuf);
}

/**
 * Triggered by Vercel Cron (`GET`) to sweep any queued/retriable background jobs
 * and dispatch deduplicated daily Telegram exam deadline reminders.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedWorkerCall(req)) {
    return NextResponse.json({ error: "Unauthorized worker call." }, { status: 401 });
  }

  try {
    const summary = await processQueuedJobs();
    const telegramAlerts = await runDailyTelegramDeadlineCheck();

    return NextResponse.json({
      ok: true,
      processed: summary.processed,
      results: summary.results,
      telegramAlerts,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[Cron:GET] Unexpected worker error:", err);
    return NextResponse.json(
      { ok: false, error: "Background queue worker error." },
      { status: 500 }
    );
  }
}

/**
 * Triggered by authorized internal enqueue/drain callers (`POST`).
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedWorkerCall(req)) {
    return NextResponse.json({ error: "Unauthorized worker call." }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Partial<QueuedJob> & {
      action?: "enqueue" | "drain";
      jobType?: BackgroundJobType;
    };

    if (body?.jobKey && body?.jobType && body?.action === "enqueue") {
      const queued = await enqueueBackgroundJob({
        jobKey: body.jobKey,
        jobType: body.jobType,
        payload: body.payload ?? {},
      });
      return NextResponse.json({ ok: true, ...queued });
    }

    if (body?.jobKey && body?.jobType) {
      const summary = await processQueuedJobs(body as QueuedJob);
      return NextResponse.json({ ok: true, ...summary });
    }

    const summary = await processQueuedJobs();
    return NextResponse.json({ ok: true, ...summary });
  } catch {
    return NextResponse.json(
      { error: "Background queue worker error." },
      { status: 500 }
    );
  }
}
