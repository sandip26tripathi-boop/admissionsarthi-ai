import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "MP MMVY & AICTE TFW B.Tech Scholarships 2027 Guide | AdmissionSarthi AI",
  description:
    "Check eligibility, family income slabs, JEE rank thresholds & automatic form matching for AICTE TFW, MP Mukhyamantri Medhavi Vidyarthi Yojana (MMVY), and Post-Matric scholarships.",
  alternates: { canonical: "/scholarships/mmvy-tfw-engineering" },
  openGraph: {
    title: "MMVY & TFW Zero-Tuition Engineering Guide | AdmissionSarthi AI",
    description:
      "Check income caps, marks thresholds & post-admission NSP/MMVY bonafide filing requirements.",
    type: "website",
  },
};

export default function MmvyTfwScholarshipPage() {
  const schemes = [
    {
      title: "AICTE TFW (Tuition Fee Waiver) — 100% Tuition Waiver",
      criteria: "Family Annual Income ≤ ₹8,00,000 • Available across State Govt, Autonomous & Private AICTE seats.",
    },
    {
      title: "MP MMVY (Mukhyamantri Medhavi Vidyarthi Yojana)",
      criteria: "MP Domicile • Income ≤ ₹6,00,000 • 70%+ in MPBSE or 85%+ in CBSE/ICSE 12th PCM + JEE Main CRL ≤ 1.5 Lakh.",
    },
    {
      title: "NSP & State Post-Matric Scholarship",
      criteria: "Income ≤ ₹2,50,000 for SC/ST/OBC-NCL students studying in recognized engineering institutions.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: schemes.map((s) => ({
      "@type": "Question",
      name: `What is eligibility for ${s.title}?`,
      acceptedAnswer: {
        "@type": "Answer",
        text: s.criteria,
      },
    })),
  };

  return (
    <main className="min-h-screen bg-[#F6F1E7] px-4 py-10 text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="rounded-3xl border border-[#B47B2B]/50 bg-[#2C1810] p-8 text-[#FFFDF9]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B47B2B]/20 px-3 py-1 text-xs font-bold text-[#D4A359]">
            <ShieldCheck className="h-4 w-4" />
            Zero-Tuition &amp; Fee-Waiver Intelligence • DPDP Act 2023 Compliant
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            AICTE TFW &amp; MP MMVY Engineering Scholarships Guide
          </h1>
          <p className="mt-3 text-base text-[#F6F1E7]/85">
            Automatically calculate your exact net payable tuition fee, 1st-day deposit, and bonafide post-admission reimbursement steps.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#B47B2B] px-6 py-3 text-base font-bold text-[#140D0A]"
          >
            <span>Start 3-Step Scholarship Check Now</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="space-y-4">
          {schemes.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#1E6B52]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{s.title}</span>
              </h2>
              <p className="mt-2 text-base opacity-85">{s.criteria}</p>
            </div>
          ))}
        </div>

        <footer className="border-t border-[#E5D9C5] pt-6 text-xs text-[#2C1810]/75 dark:border-[#3A251B] dark:text-[#F6F1E7]/75">
          Conceptualized &amp; Developed by Sandeep K. Tripathi (Senior Educator &amp; Researcher) •{" "}
          <Link href="/privacy" className="underline">Privacy (DPDP 2023)</Link> •{" "}
          <Link href="/terms" className="underline">Terms</Link>
        </footer>
      </div>
    </main>
  );
}
