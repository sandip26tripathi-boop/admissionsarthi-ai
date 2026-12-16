import { getServerEnv } from "@/lib/env";

export interface StudentEmailWebhookPayload {
  email: string;
  name: string;
  subject: string;
  message: string;
}

export interface StudentEmailWebhookResult {
  sent: boolean;
  status: "sent" | "skipped_unconfigured" | "skipped_no_email" | "failed";
}

/**
 * Formats an alert into a clear, parent- & student-friendly plain-text email body
 * and dispatches a POST request to the Google Apps Script Email Webhook.
 */
export async function sendGoogleScriptStudentEmail(
  payload: StudentEmailWebhookPayload
): Promise<StudentEmailWebhookResult> {
  const recipient = payload.email?.trim();
  if (!recipient || !recipient.includes("@")) {
    return { sent: false, status: "skipped_no_email" };
  }

  const { googleScriptEmailWebhookUrl, googleScriptWebhookSecret, appUrl } =
    getServerEnv();

  if (
    !googleScriptEmailWebhookUrl ||
    googleScriptEmailWebhookUrl.includes("your-script-id")
  ) {
    return { sent: false, status: "skipped_unconfigured" };
  }

  const formattedMessage = [
    `Namaste ${payload.name || "Student"},`,
    ``,
    payload.message.trim(),
    ``,
    `Open Your AdmissionSarthi Dashboard & My Live Alerts: ${appUrl}`,
    ``,
    `---`,
    `AdmissionSarthi AI (100% Free Autonomous Engineering Admission Engine)`,
    `Conceptualized & Developed by Sandeep K. Tripathi (Senior Educator & Researcher)`,
    `Note: Please verify final cutoffs, fee structures & deadlines on official exam/college portals.`,
  ].join("\n");

  try {
    const res = await fetch(googleScriptEmailWebhookUrl, {
      method: "POST",
      redirect: "follow",
      signal: AbortSignal.timeout(6500),
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        secret: googleScriptWebhookSecret,
        email: recipient,
        name: payload.name || "Student",
        subject: payload.subject,
        message: formattedMessage,
      }),
    });

    if (!res.ok) {
      return { sent: false, status: "failed" };
    }
    return { sent: true, status: "sent" };
  } catch {
    return { sent: false, status: "failed" };
  }
}

/**
 * Fire-and-forget non-blocking email dispatch helper so student workflows never stall.
 */
export function dispatchStudentEmailNonBlocking(
  payload: StudentEmailWebhookPayload
): void {
  void sendGoogleScriptStudentEmail(payload).catch(() => null);
}
