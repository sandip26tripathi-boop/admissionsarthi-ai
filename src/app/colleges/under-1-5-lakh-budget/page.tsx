import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { COLLEGE_CATALOG, EMPTY_STUDENT_PROFILE } from "@/lib/mock-data";
import { scoreCatalogItem } from "@/lib/match-engine";

export const metadata: Metadata = {
  title: "Top B.Tech Engineering Colleges Under ₹1.5 Lakh Annual Fee | AdmissionSarthi AI",
  description:
    "Discover AICTE/NIRF-verified NITs, State Autonomous & Private Colleges under ₹1.5 Lakh net annual fee after AICTE TFW, MMVY & Merit scholarships.",
  alternates: { canonical: "/colleges/under-1-5-lakh-budget" },
  openGraph: {
    title: "Engineering Colleges Under ₹1.5 Lakh Annual Budget | AdmissionSarthi AI",
    description:
      "Calculate your exact net payable tuition fee after AICTE TFW, MP MMVY, and Female Pragati scholarships.",
    type: "website",
  },
};

export default function BudgetUnder15LPage() {
  const sampleProfile = {
    ...EMPTY_STUDENT_PROFILE,
    state: "Madhya Pradesh",
    income_slab: "2_5L_5L" as const,
    annual_family_income_inr: 500000,
    pcm_percent: 88,
    class_12_status: "passed" as const,
    jee_status: "declared" as const,
    jee_main_crl_rank: 55000,
    max_annual_budget_inr: 150000,
  };

  const affordable = COLLEGE_CATALOG.map((c) => scoreCatalogItem(c, sampleProfile).match)
    .filter((m) => m.effective_annual_fee_inr <= 150000)
    .slice(0, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Engineering Colleges Under ₹1.5 Lakh Annual Budget",
    description:
      "Verified list of engineering colleges under ₹1.5 Lakh annual fee with TFW and MMVY scholarships.",
    url: "https://admissionsarthi-ai.vercel.app/colleges/under-1-5-lakh-budget",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: affordable.map((c, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: c.name_en,
      })),
    },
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
            DPDP Act 2023 Compliant • AICTE / NIRF Verified
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            Engineering Colleges Under ₹1.5 Lakh Net Annual Fee
          </h1>
          <p className="mt-3 text-base text-[#F6F1E7]/85">
            Net Payable Annual Fee computed after AICTE TFW (100% Tuition Waiver), MP MMVY, and Institutional Merit scholarships.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#B47B2B] px-6 py-3 text-base font-bold text-[#140D0A]"
          >
            <span>Start 3-Step Onboarding Wizard</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {affordable.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-5 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]"
            >
              <h2 className="text-lg font-bold">{c.name_en}</h2>
              <p className="mt-1 text-sm opacity-75">
                {c.branch_name} • {c.city}, {c.state}
              </p>
              <p className="mt-2 text-base font-extrabold text-[#1E6B52]">
                Net Fee: ₹{c.effective_annual_fee_inr.toLocaleString("en-IN")}/yr (NIRF Median: ₹{c.nirf_median_package_lpa} LPA)
              </p>
              <p className="mt-1 text-xs font-semibold opacity-80">
                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-[#1E6B52]" />
                {c.quota_applied}
              </p>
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
