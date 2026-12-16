import { NextRequest, NextResponse } from "next/server";
import { enqueueBackgroundJob } from "@/lib/job-queue";
import { appendAgentLog } from "@/lib/lead-store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface CollegeOutreachPayload {
  sarthiApplicationId: string;
  studentName: string;
  studentEmail?: string;
  state: string;
  category: string;
  incomeSlab: string;
  academicSummary: string;
  preferredBranches: string[];
  targetCode: string;
  targetName: string;
  recipientEmails: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CollegeOutreachPayload;
    if (!body?.targetCode || !body?.recipientEmails?.length) {
      return NextResponse.json(
        { error: "targetCode and recipientEmails are required." },
        { status: 400 }
      );
    }

    const subject = `Scholarship & Early-Bird Fee Waiver Request (${body.sarthiApplicationId}) — ${body.studentName}`;
    const textBody = [
      `Dear Admissions Officer (${body.targetName}),`,
      ``,
      `Please evaluate this verified candidate profile submitted via AdmissionSarthi AI for Early-Bird, Merit, or TFW/MMVY fee-waiver consideration:`,
      `- Sarthi Application ID: ${body.sarthiApplicationId}`,
      `- Candidate Name: ${body.studentName}`,
      `- Domicile State & Category: ${body.state} (${body.category})`,
      `- Family Income Slab: ${body.incomeSlab}`,
      `- Academic Summary: ${body.academicSummary}`,
      `- Preferred Branches: ${body.preferredBranches.join(", ")}`,
      ``,
      `Kindly reply with provisional scholarship / fee-waiver eligibility.`,
    ].join("\n");

    await enqueueBackgroundJob({
      jobKey: `college-waiver:${body.sarthiApplicationId}:${body.targetCode}`,
      jobType: "outbound_college_email",
      payload: {
        sarthiApplicationId: body.sarthiApplicationId,
        studentName: body.studentName,
        studentEmail: body.studentEmail,
        collegeId: body.targetCode,
        collegeName: body.targetName,
        recipientEmails: body.recipientEmails,
        subject,
        textBody,
      },
    });
    const emailMode = "queued_async";

    const summary = `Dispatched Early-Bird / Merit / TFW fee-waiver outreach to ${body.targetName} (${body.recipientEmails.join(", ")}).`;
    await appendAgentLog(
      body.sarthiApplicationId || "SARTHI",
      body.studentName || "Student",
      "Agent 2 — Exam & Auto-Fill",
      summary
    );

    const admin = createSupabaseAdminClient();
    if (admin) {
      try {
        await admin.from("agent_logs").insert({
          agent_name: "agent_2_exam_autofill",
          status: "completed",
          llm_provider: "rule_engine",
          summary_en: `${body.sarthiApplicationId}: ${summary}`,
          summary_hi: `${body.sarthiApplicationId}: ${body.targetName} को छात्रवृत्ति/फीस छूट अनुरोध भेजा गया।`,
          output_payload: {
            sarthi_application_id: body.sarthiApplicationId,
            targetCode: body.targetCode,
            recipients: body.recipientEmails,
            emailMode,
          },
        });
      } catch {
        // Non-blocking fallback
      }
    }

    return NextResponse.json({
      dispatched: true,
      emailMode,
      recipients: body.recipientEmails,
      summary,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to dispatch college scholarship outreach." },
      { status: 500 }
    );
  }
}
