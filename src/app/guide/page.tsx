import type { Metadata } from "next";
import { UserGuideView } from "@/components/UserGuideView";

export const metadata: Metadata = {
  title: "User Guide (उपयोग गाइड) | AdmissionSarthi AI",
  description:
    "Complete bilingual step-by-step user guide for students & parents: Google Sign-In, Safe/Moderate/Dream college matching, Girls' Safety Scorecard, Compare Tool, Scholarships, PDF Reports, Free Telegram Alerts, and DPDP Privacy Controls.",
};

export default function GuidePage() {
  return <UserGuideView />;
}
