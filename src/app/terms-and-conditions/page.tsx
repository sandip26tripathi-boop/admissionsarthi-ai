import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms & Conditions | AdmissionSarthi AI",
  description:
    "Terms of use for AdmissionSarthi AI autonomous college matching, outreach desk, and placement launchpad.",
};

export default function TermsPage() {
  return (
    <LegalPageShell title="Terms & Conditions" updatedAt="December 2026">
      <p>
        By accessing AdmissionSarthi AI, students and parents agree to provide
        accurate academic, category, and income information. Automated outreach emails
        and Spot/CLC PDF forms are generated based on user-submitted and
        DigiLocker-parsed records.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        1. Scope of Autonomous Assistance
      </h2>
      <p>
        AdmissionSarthi AI assists with exam tracking, Top-5 ROI matching, inquiry
        dispatch, and post-admission placement roadmaps. Final seat allotment remains
        exclusively governed by official counselling bodies (JoSAA, CSAB, MP DTE,
        BITS, COMEDK) and respective institutions.
      </p>
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        2. Acceptable Use
      </h2>
      <p>
        Users must not upload forged certificates or misuse college nodal officer
        outreach tools for spam. Conceptualized &amp; Developed by Sandeep K.
        Tripathi (M.Sc. Mathematics, M.A., B.Ed. — Senior Educator), Bhopal /
        Narmadapuram, MP.
      </p>
    </LegalPageShell>
  );
}
