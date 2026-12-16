import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { enqueueBackgroundJob } from "@/lib/job-queue";
import { appendAgentLog } from "@/lib/lead-store";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/redis";

interface OutreachPayload {
  sarthiApplicationId?: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  state?: string;
  category?: string;
  incomeSlab?: string;
  academicSummary?: string;
  preferredBranches?: string[];
  budgetCapLabel?: string;
  collegeId: string;
  collegeName?: string;
  recipientEmail: string;
  subject?: string;
  body?: string;
}

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(
      getClientIdentifier(req, "outreach-send"),
      15,
      60
    );
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, "en");
    }

    const payload = (await req.json()) as OutreachPayload;
    if (!payload?.recipientEmail || !payload?.collegeId) {
      return NextResponse.json(
        { error: "collegeId and recipientEmail are required." },
        { status: 400 }
      );
    }

    const sarthiId = payload.sarthiApplicationId || `SARTHI-${Date.now()}`;
    const collegeName = payload.collegeName || payload.collegeId;
    const tagSubject = payload.subject
      ? `[${sarthiId}] ${payload.subject}`
      : `[${sarthiId}] Admission & Merit/TFW Fee-Waiver Inquiry — ${
          payload.studentName || "Verified Candidate"
        }`;

    const structuredBody =
      payload.body ||
      [
        `Dear Admissions & Scholarship Office (${collegeName}),`,
        ``,
        `Please review the verified candidate profile routed via AdmissionSarthi AI:`,
        `- Reference ID: [${sarthiId}]`,
        `- Candidate Name: ${payload.studentName || "Verified Candidate"}`,
        `- Home State & Category: ${payload.state || "India"} (${payload.category || "GEN"})`,
        `- Annual Family Income Slab: ${payload.incomeSlab || "Disclosed"}`,
        `- Academic Scores: ${payload.academicSummary || "PCM Verified"}`,
        `- Preferred Branches: ${(payload.preferredBranches ?? ["CSE"]).join(", ")}`,
        `- Parent Annual Budget Cap: ${payload.budgetCapLabel || "Standard"}`,
        ``,
        `We formally request:`,
        `1. Applicable Merit Scholarship / AICTE TFW / MMVY Fee-Waiver Eligibility`,
        `2. Net Payable Annual Fee after scholarship deductions`,
        `3. Provisional Seat Reservation Terms & Counselling Reporting Dates`,
        ``,
        `Kindly keep [${sarthiId}] in Subject / Reply-To so our system alerts the parent immediately.`,
      ].join("\n");

    const { resendFromEmail } = getServerEnv();
    const replyToTagged = resendFromEmail.includes("@")
      ? resendFromEmail.replace("@", `+${sarthiId.toLowerCase()}@`)
      : `admissions+${sarthiId.toLowerCase()}@admissionsarthi.in`;

    // Offload email delivery & communication logging to asynchronous background worker
    const queued = await enqueueBackgroundJob({
      jobKey: `outreach:${sarthiId}:${payload.collegeId}`,
      jobType: "outbound_college_email",
      payload: {
        sarthiApplicationId: sarthiId,
        studentName: payload.studentName,
        studentEmail: payload.studentEmail,
        collegeId: payload.collegeId,
        collegeName,
        recipientEmails: [payload.recipientEmail],
        subject: tagSubject,
        textBody: structuredBody,
      },
    });

    await appendAgentLog(
      sarthiId,
      payload.studentName || "Student",
      "Agent 2 — Exam & Auto-Fill",
      `Queued [${sarthiId}] fee-waiver & provisional seat inquiry for ${collegeName} (${payload.recipientEmail}).`
    );

    return NextResponse.json({
      status: "sent",
      stage: "inquiry_sent",
      mode: queued.deduplicated ? "deduplicated_queue" : "queued_async",
      messageId: queued.jobId,
      sarthiApplicationId: sarthiId,
      replyTo: replyToTagged,
    });
  } catch {
    return NextResponse.json(
      { error: "Outreach dispatch error." },
      { status: 500 }
    );
  }
}
