import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Refund Policy | AdmissionSarthi AI",
  description:
    "Cancellation and refund policy for AdmissionSarthi AI Pro Admission Desk subscriptions.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell title="Refund & Cancellation Policy" updatedAt="December 2026">
      <p>
        Profile creation, AI document verification, and eligibility checks are completely
        free prior to activation.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        All-Inclusive Complete Admission Assistance (₹299 One-Time Fee)
      </h2>
      <p>
        If a user pays the single all-inclusive ₹299 one-time fee via Razorpay / UPI and
        experiences a duplicate charge or technical failure preventing kit or outreach
        generation,
        a full refund request can be raised within 7 days of payment by emailing{" "}
        <a
          href="mailto:ask.sandeepktripathi@gmail.com"
          className="text-blue-600 underline"
        >
          ask.sandeepktripathi@gmail.com
        </a>{" "}
        or contacting +91 9039757766 with the Razorpay Transaction ID. Approved
        refunds are processed back to the original payment method within 5–7 working
        days.
      </p>
    </LegalPageShell>
  );
}
