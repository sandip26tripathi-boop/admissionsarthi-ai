import type { Metadata } from "next";
import "./globals.css";
import { getServerEnv } from "@/lib/env";

const appUrl = getServerEnv().appUrl;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "AdmissionSarthi AI — 100% Autonomous Auto-Admission Engine",
    template: "%s | AdmissionSarthi AI",
  },
  description:
    "Enter your details once. AdmissionSarthi AI silently fills forms, matches top AICTE/NIRF colleges, secures your engineering seat, and alerts you only for final fee payment and confirmation.",
  keywords: [
    "AdmissionSarthi AI",
    "Autonomous College Admission",
    "MP DTE Counselling",
    "JEE Main Seat Allotment",
    "TFW MMVY Scholarship",
    "MANIT Bhopal SGSITS IET DAVV JEC LNCT",
  ],
  openGraph: {
    type: "website",
    url: appUrl,
    title: "AdmissionSarthi AI — Autonomous Auto-Admission Engine",
    description:
      "100% Autonomous engineering admission engine for Class 12 PCM & JEE students in English and Hindi.",
    siteName: "AdmissionSarthi AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "AdmissionSarthi AI — Your Engineering Seat, Secured Automatically",
    description:
      "One-time onboarding, DigiLocker PDF verification, and ready-to-lock seat approvals.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-[#C59B27]/25">
        {children}
      </body>
    </html>
  );
}
