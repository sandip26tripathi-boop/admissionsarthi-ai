import type { Metadata } from "next";
import "./globals.css";
import { getServerEnv } from "@/lib/env";

const appUrl = getServerEnv().appUrl;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "AdmissionSarthi AI — Autonomous Class 12 PCM Admission & Placement Engine",
    template: "%s | AdmissionSarthi AI",
  },
  description:
    "Commercial multi-agent AI platform for Class 12 PCM & JEE students: DigiLocker verification, Top-5 ROI college lock, Spot/CLC seat-lock PDFs, autonomous outreach, and 4-year placement launchpad in English, Hindi & Bhojpuri.",
  keywords: [
    "AdmissionSarthi AI",
    "JEE Main College Predictor",
    "MP DTE Counselling",
    "TFW MMVY Scholarship",
    "CLC Spot Round Admission",
    "Engineering College ROI Comparator",
    "Class 12 PCM Career Roadmap",
  ],
  openGraph: {
    type: "website",
    url: appUrl,
    title: "AdmissionSarthi AI — End-to-End Admission & Placement Engine",
    description:
      "Lock your Top-5 high-ROI engineering colleges, automate admission cell emails, download Spot/CLC PDFs, and unlock your 4-year placement roadmap.",
    siteName: "AdmissionSarthi AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "AdmissionSarthi AI — Autonomous Admission & Placement Engine",
    description:
      "From Class 12 PCM onboarding to confirmed seat & 4-year placement readiness.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
