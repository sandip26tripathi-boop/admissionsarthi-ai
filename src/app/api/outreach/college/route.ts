import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { appendAgentLog } from "@/lib/lead-store";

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

    const { resendApiKey, resendFromEmail, supabaseUrl, supabaseServiceRoleKey } =
      getServerEnv();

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

    let emailMode = "logged_outreach";
    if (resendApiKey && !resendApiKey.includes("your_")) {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: resendFromEmail,
          to: body.recipientEmails,
          subject,
          text: textBody,
        }),
      }).catch(() => null);

      if (resendRes?.ok) {
        emailMode = "live_resend";
      }
    }

    const summary = `Dispatched Early-Bird / Merit / TFW fee-waiver outreach to ${body.targetName} (${body.recipientEmails.join(", ")}).`;
    await appendAgentLog(
      body.sarthiApplicationId || "SARTHI",
      body.studentName || "Student",
      "Scholarship & Fee-Waiver Outreach",
      summary
    );

    if (
      supabaseUrl &&
      supabaseServiceRoleKey &&
      !supabaseUrl.includes("your-project-id")
    ) {
      try {
        const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
          auth: { persistSession: false },
        });
        await admin.from("agent_logs").insert({
          agent_name: "agent_4_college_outreach",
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
