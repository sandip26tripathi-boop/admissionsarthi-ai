import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/PrivacyPolicyView";

export const metadata: Metadata = {
  title: "Privacy Policy (DPDP Act 2023) | AdmissionSarthi AI",
  description:
    "Bilingual DPDP Act 2023 Privacy Policy: zero server storage of Aadhaar, photos, signatures, or marksheets, minimal counseling profile data, minor consent clause, and 1-click Delete My Data.",
};

export default function PrivacyPage() {
  return <PrivacyPolicyView />;
}
