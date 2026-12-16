import { NextRequest, NextResponse } from "next/server";
import {
  getExamCalendarStore,
  updateExamCalendarEntry,
} from "@/lib/lead-store";
import { enqueueBackgroundJob } from "@/lib/job-queue";
import { ExamCalendarEntry } from "@/types/edupath";

const ADMIN_EMAIL = "ask.sandeepktripathi@gmail.com";

export async function GET() {
  return NextResponse.json({ calendar: getExamCalendarStore() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      adminEmail?: string;
      entry?: ExamCalendarEntry;
    };
    if (body?.adminEmail?.toLowerCase() !== ADMIN_EMAIL) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (!body?.entry?.id) {
      return NextResponse.json(
        { error: "Valid exam entry is required." },
        { status: 400 }
      );
    }

    const updated = updateExamCalendarEntry(body.entry);
    await enqueueBackgroundJob({
      jobKey: `calendar-sync:${body.entry.id}:${Date.now()}`,
      jobType: "bulk_alert_sync",
      payload: { updatedExamCode: body.entry.code },
    });
    return NextResponse.json({ calendar: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update master calendar." },
      { status: 500 }
    );
  }
}
