import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { COLLEGE_CATALOG } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Sakhi: 20% Women-in-Engineering Quota, Pragati Scholarship & Safe Campuses | AdmissionSarthi AI",
  description:
    "Explore IGDTUW Delhi, Banasthali Vidyapith, Cummins Pune & 20% Female Supernumerary JEE seats with AICTE Pragati ₹50,000/yr scholarship and verified campus safety index.",
  alternates: { canonical: "/girls/women-engineering-quota-safety" },
  openGraph: {
    title: "20% Female Supernumerary Quota & Safe Campus Guide | AdmissionSarthi AI",
    description:
      "Unlock Sakhi Female Supernumerary rank matching, AICTE Pragati grants, and 24x7 Girls Hostel + ICC safety verification.",
    type: "website",
  },
};

export default function WomenEngineeringQuotaPage() {
  const womenColleges = COLLEGE_CATALOG.filter((c) => c.women_only);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "20% Female Supernumerary Quota & Safe Campus Guide",
    url: "https://admissionsarthi-ai.vercel.app/girls/women-engineering-quota-safety",
    about: "AICTE Pragati Scholarship, Female Supernumerary Engineering Quotas, Campus Safety",
  };

  return (
    <main className="min-h-screen bg-[#F6F1E7] px-4 py-10 text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="rounded-3xl border border-[#1E6B52]/50 bg-[#2C1810] p-8 text-[#FFFDF9]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
            <Sparkles className="h-4 w-4" />
            Sakhi Women-in-Engineering Quota &amp; Safety Shield
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            20% Female Supernumerary Quota, AICTE Pragati &amp; Campus Safety
          </h1>
          <p className="mt-3 text-base text-[#F6F1E7]/85">
            Automatic girl-specific rank matching, AICTE Pragati (₹50,000/yr), Gaon Ki Beti, CSR Women-in-Tech grants, and verified Girls Hostel + Active ICC safety checks.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#B47B2B] px-6 py-3 text-base font-bold text-[#140D0A]"
          >
            <span>Activate Sakhi Women Shield in Wizard</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {womenColleges.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-5 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]"
            >
              <h2 className="text-lg font-bold">{c.short_name}</h2>
              <p className="mt-1 text-sm opacity-75">
                {c.city}, {c.state}
              </p>
              <p className="mt-2 text-sm font-bold text-[#1E6B52]">
                Median: ₹{c.nirf_median_package_lpa} LPA • {c.three_year_placement_pct}% Placed
              </p>
              <p className="mt-2 text-xs font-semibold text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#1E6B52]" />
                {c.campus_safety_index}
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
