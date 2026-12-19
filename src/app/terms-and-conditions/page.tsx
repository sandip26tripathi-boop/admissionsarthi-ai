import type { Metadata } from "next";
import { TermsOfUseView } from "@/components/TermsOfUseView";

export const metadata: Metadata = {
  title: "Terms of Use & Disclaimer | AdmissionSarthi AI",
  description:
    "Terms of Use and Important Disclaimer for AdmissionSarthi AI.",
};

export default function TermsAndConditionsAliasPage() {
  return <TermsOfUseView />;
}
