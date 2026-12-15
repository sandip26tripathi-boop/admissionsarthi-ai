import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | AdmissionSarthi AI",
  description:
    "How AdmissionSarthi AI protects student DigiLocker PDFs, personal marks, and provides 1-click permanent data deletion.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell title="Privacy Policy" updatedAt="December 2026">
      <p>
        AdmissionSarthi AI respects the privacy of Class 12 students and parents. All
        personal details (name, date of birth, category, family income, and board/JEE
        scores) and uploaded DigiLocker documents are used strictly for eligibility
        verification, Top-5 college ROI matching, and user-approved college outreach.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        1. Document Storage & Zero Unauthorized Sharing
      </h2>
      <p>
        Uploaded PDFs are stored in private, Row-Level Security (RLS) protected
        Supabase Storage buckets accessible only to the authenticated student. We
        never sell student contact data to third-party marketing aggregators.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        2. One-Click Instant Data Wipe
      </h2>
      <p>
        Students and parents can click{" "}
        <strong>&ldquo;Delete My Data Permanently&rdquo;</strong> directly inside the
        dashboard navbar at any time to immediately erase all profile records,
        documents, outreach history, and agent logs.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        3. Grievance & Data Protection Contact
      </h2>
      <p>
        Contact Sandeep K. Tripathi at{" "}
        <a
          href="mailto:ask.sandeepktripathi@gmail.com"
          className="text-blue-600 underline"
        >
          ask.sandeepktripathi@gmail.com
        </a>{" "}
        or +91 9039757766 (Bhopal / Narmadapuram, Madhya Pradesh, India).
      </p>
    </LegalPageShell>
  );
}
