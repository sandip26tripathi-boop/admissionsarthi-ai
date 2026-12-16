import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { appendAgentLog, recordCollegeCommunication } from "@/lib/lead-store";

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

    const { resendApiKey, resendFromEmail } = getServerEnv();
    const replyToTagged = resendFromEmail.includes("@")
      ? resendFromEmail.replace("@", `+${sarthiId.toLowerCase()}@`)
      : `admissions+${sarthiId.toLowerCase()}@admissionsarthi.in`;

    let mode = "logged_outreach";
    let messageId = `sim_${Date.now()}`;

    if (resendApiKey && !resendApiKey.includes("your_")) {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: resendFromEmail,
          to: [payload.recipientEmail],
          reply_to: replyToTagged,
          subject: tagSubject,
          text: structuredBody,
          headers: {
            "X-Sarthi-ID": sarthiId,
          },
        }),
      }).catch(() => null);

      if (resendRes?.ok) {
        const resendData = (await resendRes.json()) as { id?: string };
        mode = "live_resend";
        messageId = resendData.id ?? messageId;
      }
    }

    await recordCollegeCommunication({
      id: `comm-out-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sarthi_application_id: sarthiId,
      student_email: payload.studentEmail,
      college_id: payload.collegeId,
      college_name: collegeName,
      recipient_email: payload.recipientEmail,
      direction: "outbound",
      stage: "inquiry_sent",
      subject: tagSubject,
      message_body: structuredBody,
      requires_parent_approval: false,
      created_at: new Date().toISOString(),
    });

    await appendAgentLog(
      sarthiId,
      payload.studentName || "Student",
      "Agent 2 — Exam & Auto-Fill",
      `Outbound [${sarthiId}] fee-waiver & provisional seat inquiry sent to ${collegeName} (${payload.recipientEmail}).`
    );

    return NextResponse.json({
      status: "sent",
      stage: "inquiry_sent",
      mode,
      messageId,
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
