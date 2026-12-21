import type { Metadata } from "next";
import "./globals.css";
import { getServerEnv } from "@/lib/env";
import { Analytics } from "@vercel/analytics/next";

const appUrl = getServerEnv().appUrl;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "AdmissionSarthi AI — 100% Autonomous Auto-Admission Engine",
    template: "%s | AdmissionSarthi AI",
  },
  description:
    "100% Free for Students — Submit your details once. AdmissionSarthi AI silently prepares exam forms, unlocks TFW/MMVY/Sakhi scholarships, and builds counselling choices.",
  keywords: [
    "AdmissionSarthi AI",
    "Autonomous College Admission",
    "MP DTE Counselling",
    "JEE Main Seat Allotment",
    "TFW MMVY Scholarship",
    "CLC Spot Round",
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

const jsonLdSchemas = [
  {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "AdmissionSarthi AI",
    url: appUrl,
    description:
      "Autonomous Class 12 PCM & JEE engineering admission engine with TFW, MMVY, Female Supernumerary, and CLC Spot round support.",
    founder: {
      "@type": "Person",
      name: "Sandeep K. Tripathi",
      jobTitle: "Senior Educator & Researcher",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Bhopal / Narmadapuram",
      addressRegion: "Madhya Pradesh",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-9039757766",
      email: "ask.sandeepktripathi@gmail.com",
      contactType: "admissions support",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How does AdmissionSarthi AI work for 12th Appearing students without a JEE rank?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "When you select 12th Appearing and Result Awaited, our backend tracks JEE, State CET, BITSAT, and VITEEE deadlines, pre-fills registration forms, and activates your Zero-Drop Plan-B shield.",
        },
      },
      {
        "@type": "Question",
        name: "Are TFW, MMVY, and Female Supernumerary quotas checked automatically?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Based on Gender, Home State, Board %, and Family Income, the engine unlocks TFW, MP MMVY, Female Supernumerary seats, and AICTE Pragati scholarships automatically.",
        },
      },
    ],
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen overflow-x-hidden antialiased selection:bg-[#C59B27]/25">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchemas) }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
