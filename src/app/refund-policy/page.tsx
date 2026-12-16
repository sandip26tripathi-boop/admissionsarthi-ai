import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Zero-Fee & Cancellation Policy | AdmissionSarthi AI",
  description:
    "AdmissionSarthi AI is 100% Free for students with zero platform charges, subscriptions, or hidden fees.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell title="Zero-Fee Platform Policy" updatedAt="December 2026">
      <h2 className="text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
        100% Free for All Students
      </h2>
      <p>
        AdmissionSarthi AI is completely free for students and parents. All features—including
        the 3-step AI-verified onboarding wizard, camera document auto-scanner,
        priority-ranked shortlist, two-way college scholarship outreach, 24×7 AI Sarthi
        assistant, and reporting checklists—are available at zero platform cost.
      </p>
      <p>
        Official exam application fees (e.g., NTA JEE Main) or institutional counselling fees
        are paid directly on the respective government or college portal—never to
        AdmissionSarthi AI. For any support queries, contact{" "}
        <a
          href="mailto:ask.sandeepktripathi@gmail.com"
          className="text-[#B47B2B] underline"
        >
          ask.sandeepktripathi@gmail.com
        </a>
        .
      </p>
    </LegalPageShell>
  );
}
