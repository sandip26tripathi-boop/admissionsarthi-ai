import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { appendAgentLog } from "@/lib/lead-store";

interface NotificationPayload {
  sarthiApplicationId: string;
  milestone:
    | "Profile Activated"
    | "Exam Form Ready for Agree/Skip"
    | "Admit Card Out"
    | "Result Fetched"
    | "Seat Locked"
    | "Expert Callback Requested";
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  parentEmail: string;
  parentPhone: string;
  details: string;
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as NotificationPayload;
    if (!payload?.milestone || !payload?.studentEmail) {
      return NextResponse.json(
        { error: "Milestone and recipient email are required." },
        { status: 400 }
      );
    }

    const { resendApiKey, resendFromEmail, whatsappWebhookUrl } = getServerEnv();
    const recipients = [payload.studentEmail, payload.parentEmail].filter(Boolean);
    let emailMode = "logged";
    let whatsappMode = "logged";

    if (resendApiKey && !resendApiKey.includes("your_") && recipients.length > 0) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(4500),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: resendFromEmail,
            to: recipients,
            subject: `[AdmissionSarthi AI • ${payload.sarthiApplicationId}] ${payload.milestone}`,
            text: `Dear ${payload.studentName} & Parent/Guardian,\n\nMilestone Update: ${payload.milestone}\nApplication ID: ${payload.sarthiApplicationId}\n\n${payload.details}\n\nSupport: ask.sandeepktripathi@gmail.com | +91 9039757766`,
          }),
        });
        if (res.ok) emailMode = "live_resend";
      } catch {
        // Non-blocking fallback
      }
    }

    if (whatsappWebhookUrl) {
      try {
        const waRes = await fetch(whatsappWebhookUrl, {
          method: "POST",
          signal: AbortSignal.timeout(4000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phones: [payload.studentPhone, payload.parentPhone].filter(Boolean),
            milestone: payload.milestone,
            applicationId: payload.sarthiApplicationId,
            message: payload.details,
          }),
        });
        if (waRes.ok) whatsappMode = "live_whatsapp";
      } catch {
        // Non-blocking fallback
      }
    }

    await appendAgentLog(
      payload.sarthiApplicationId,
      payload.studentName,
      "Agent 4 — Parent Clarity & Admission Closer",
      `Milestone [${payload.milestone}] dispatched (Email: ${emailMode}, WhatsApp: ${whatsappMode}) to Student & Parent.`
    );

    return NextResponse.json({
      notified: true,
      emailMode,
      whatsappMode,
    });
  } catch {
    return NextResponse.json(
      { error: "Notification trigger error." },
      { status: 500 }
    );
  }
}
