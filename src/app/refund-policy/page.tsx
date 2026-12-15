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
        The core Top-5 College Match & Lock Engine, DigiLocker PDF verification, and
        3-college ROI comparator are available free of cost.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        Pro Admission Desk (₹999 / Counselling Season)
      </h2>
      <p>
        If a user upgrades to the Pro Admission Desk via Razorpay and experiences a
        duplicate charge or technical failure preventing report/outreach generation,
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
