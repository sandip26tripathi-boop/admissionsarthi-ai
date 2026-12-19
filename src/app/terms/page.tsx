import type { Metadata } from "next";
import { TermsOfUseView } from "@/components/TermsOfUseView";

export const metadata: Metadata = {
  title: "Terms of Use & Disclaimer | AdmissionSarthi AI",
  description:
    "Bilingual Terms of Use & Disclaimer: independent guidance tool not affiliated with JoSAA/CSAB/NTA/AICTE/DTE, reference estimate notice, and anti-bot fair use.",
};

export default function TermsPage() {
  return <TermsOfUseView />;
}
