import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Official Data Disclaimer | AdmissionSarthi AI",
  description:
    "Official data sourcing disclosure referencing AICTE, NIRF, JoSAA, and State DTE counselling records.",
};

export default function DisclaimerPage() {
  return (
    <LegalPageShell title="Official Data Disclaimer" updatedAt="December 2026">
      <p>
        <strong>Official Data Sources:</strong> College rankings, accreditation
        status, fee structures, opening/closing cutoffs, median salary figures, and
        scholarship rules displayed on AdmissionSarthi AI are sourced and compiled
        from official public records published by <strong>AICTE</strong>,{" "}
        <strong>NIRF (Ministry of Education)</strong>, <strong>JoSAA / CSAB</strong>,
        and <strong>State DTE (such as DTE Madhya Pradesh)</strong> portals.
      </p>
      <p>
        AdmissionSarthi AI is an independent EdTech execution platform conceptualized
        and developed by Sandeep K. Tripathi (M.Sc. Mathematics, M.A., B.Ed. — Senior
        Educator) and is not directly affiliated with NTA, JoSAA, AICTE, or any State
        Government Directorate.
      </p>
      <p>
        Students and parents are advised to verify final Spot Round / CLC seat
        vacancies, fee waivers (TFW / MMVY), and deadlines on the official college or
        counselling authority portal before fee payment.
      </p>
    </LegalPageShell>
  );
}
