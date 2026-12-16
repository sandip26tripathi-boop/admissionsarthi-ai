import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import {
  enqueueBackgroundJob,
  processQueuedJobs,
  QueuedJob,
  BackgroundJobType,
} from "@/lib/job-queue";

function isAuthorizedWorkerCall(req: NextRequest): boolean {
  const { cronSecret, qstashToken } = getServerEnv();
  if (!cronSecret && !qstashToken) return true;
  const auth = req.headers.get("authorization") ?? "";
  const upstashSig = req.headers.get("upstash-signature") ?? "";
  if (cronSecret && auth === `Bearer ${cronSecret}`) return true;
  if (upstashSig) return true;
  return !cronSecret;
}

/**
 * Triggered by Vercel Cron (`GET`) to sweep any queued/retriable background jobs.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedWorkerCall(req)) {
    return NextResponse.json({ error: "Unauthorized worker call." }, { status: 401 });
  }

  const summary = await processQueuedJobs();
  return NextResponse.json({
    ok: true,
    processed: summary.processed,
    results: summary.results,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Triggered by QStash or internal fire-and-forget enqueue callers (`POST`).
 */
export async function POST(req: NextRequest) {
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
