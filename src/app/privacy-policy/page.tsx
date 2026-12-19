import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/PrivacyPolicyView";

export const metadata: Metadata = {
  title: "Privacy Policy (DPDP Act 2023) | AdmissionSarthi AI",
  description:
    "DPDP Act 2023 Data Minimization Privacy Policy for AdmissionSarthi AI.",
};

export default function PrivacyPolicyAliasPage() {
  return <PrivacyPolicyView />;
}
