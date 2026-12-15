import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

interface OutreachPayload {
  collegeId: string;
  recipientEmail: string;
  subject: string;
  body: string;
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as OutreachPayload;
    if (!payload?.recipientEmail || !payload?.subject || !payload?.body) {
      return NextResponse.json(
        { error: "Recipient email, subject, and body are required." },
        { status: 400 }
      );
    }

    const { resendApiKey, resendFromEmail } = getServerEnv();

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
          subject: payload.subject,
          text: payload.body,
        }),
      });

      const resendData = (await resendRes.json()) as { id?: string; message?: string };
      if (!resendRes.ok) {
        return NextResponse.json(
          { error: resendData.message ?? "Email dispatch failed." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        status: "sent",
        mode: "live_resend",
        messageId: resendData.id ?? null,
      });
    }

    return NextResponse.json({
      status: "sent",
      mode: "sandbox_preview",
      messageId: `sim_${Date.now()}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Outreach dispatch error." },
      { status: 500 }
    );
  }
}
