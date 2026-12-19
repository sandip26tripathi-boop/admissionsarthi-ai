"use client";

import { useState } from "react";
import {
  BookOpen,
  Calculator,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import { BRANCH_REALITY_INFO } from "@/lib/mock-data";
import { CollegeMatch, Language, PlanBPathway, StudentProfile } from "@/types/edupath";

export function CompareCollegesModal({
  lang,
  student,
  colleges,
  initialSelectedIds,
  onClose,
}: {
  lang: Language;
  student: StudentProfile;
  colleges: CollegeMatch[];
  initialSelectedIds?: string[];
  onClose: () => void;
}) {
  const seedIds =
    initialSelectedIds && initialSelectedIds.length >= 2
      ? initialSelectedIds.slice(0, 3)
      : [
          colleges[0]?.id ?? "",
          colleges[1]?.id ?? colleges[0]?.id ?? "",
          colleges[2]?.id ?? "",
        ].filter(Boolean);

  const [selectedIds, setSelectedIds] = useState<string[]>(seedIds);

  const pickedColleges = selectedIds
    .map((id) => colleges.find((c) => c.id === id))
    .filter((c): c is CollegeMatch => Boolean(c));

  if (pickedColleges.length < 2) return null;

  const updateSlot = (idx: number, newId: string) => {
    setSelectedIds((prev) => {
      const next = [...prev];
      if (!newId) {
        return next.filter((_, i) => i !== idx);
      }
      next[idx] = newId;
      return next;
    });
  };

  const rows: {
    label: string;
    render: (col: CollegeMatch) => string;
    isUrl?: boolean;
  }[] = [
    {
      label: lang === "hi" ? "श्रेणी (Safe / Moderate / Dream)" : "Match Tier",
      render: (col) => `${col.fit_category} (${col.match_probability_pct}%)`,
    },
    {
      label: lang === "hi" ? "वार्षिक ट्यूशन व हॉस्टल फीस" : "Annual Tuition + Hostel Fee",
      render: (col) =>
        `₹${col.effective_annual_fee_inr.toLocaleString("en-IN")}/yr Tuition • ₹${col.hostel_fee_annual_inr.toLocaleString("en-IN")}/yr Hostel`,
    },
    {
      label: lang === "hi" ? "4-वर्षीय कुल अनुमानित फीस" : "4-Year Total Net Fee",
      render: (col) =>
        `₹${(col.total_4yr_net_fee_inr + col.hostel_fee_annual_inr * 4).toLocaleString("en-IN")}`,
    },
    {
      label: lang === "hi" ? "प्लेसमेंट व मीडियन पैकेज" : "Placement % & Median Package",
      render: (col) =>
        `₹${col.nirf_median_package_lpa} LPA (${col.three_year_placement_pct}% placed)`,
    },
    {
      label: lang === "hi" ? "ROI अनुपात (4-वर्षीय फीस बनाम पैकेज)" : "ROI Ratio (Package / 4-Yr Cost)",
      render: (col) => `${col.roi_ratio}x ROI Ratio`,
    },
    {
      label: lang === "hi" ? "महिला सुरक्षा स्कोर व गर्ल्स हॉस्टल" : "Safety Score & Girls' Hostel",
      render: (col) =>
        `${col.safety_score.toFixed(1)} / 5.0 • Girls Hostel: ${
          col.girls_hostel_available ? "Available" : "Verify"
        }`,
    },
    {
      label: lang === "hi" ? "आधिकारिक वेबसाइट" : "Official Website",
      render: (col) => col.official_website,
      isUrl: true,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
          <div className="flex items-center gap-2 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
            <Scale className="h-5 w-5 text-[#B47B2B]" />
            <span>
              {lang === "hi"
                ? `${pickedColleges.length} कॉलेजों की सीधी तुलना (फीस, ROI व सुरक्षा)`
                : `Side-by-Side ${pickedColleges.length}-College Comparison (Fees, Placement, ROI & Safety)`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((slotIdx) => {
            const currentId = pickedColleges[slotIdx]?.id ?? "";
            const isOptionalThird = slotIdx === 2;
            return (
              <select
                key={slotIdx}
                value={currentId}
                onChange={(e) => updateSlot(slotIdx, e.target.value)}
                className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm font-bold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#FFFDF9]"
              >
                {isOptionalThird && (
                  <option value="">
                    {lang === "hi" ? "+ तीसरा कॉलेज चुनें (वैकल्पिक)" : "+ Add 3rd College (Optional)"}
                  </option>
                )}
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.choice_priority} {c.short_name} ({c.branch_code})
                  </option>
                ))}
              </select>
            );
          })}
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E5D9C5] dark:border-[#3A251B]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#2C1810] text-[#FFFDF9]">
                <th className="p-3.5 font-bold">Criteria</th>
                {pickedColleges.map((col, i) => (
                  <th key={`${col.id}-${i}`} className="p-3.5 font-bold text-[#D4A359]">
                    {col.short_name} ({col.branch_code})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5D9C5] dark:divide-[#3A251B]">
              {rows.map((r) => (
                <tr key={r.label} className="bg-[#FFFDF9] dark:bg-[#221611]">
                  <td className="p-3.5 font-semibold text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                    {r.label}
                  </td>
                  {pickedColleges.map((col, i) => {
                    const value = r.render(col);
                    return (
                      <td key={`${col.id}-${i}-${r.label}`} className="p-3.5 font-bold">
                        {r.isUrl ? (
                          <a
                            href={value}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#1E6B52] underline hover:opacity-80 dark:text-emerald-300"
                          >
                            {value} ↗
                          </a>
                        ) : (
                          value
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
          Student Home State: {student.state || "All India"} • Reference estimates — verify final figures on linked official websites.
        </p>
      </div>
    </div>
  );
}

export function LoanEmiModal({
  lang,
  college,
  onClose,
}: {
  lang: Language;
  college: CollegeMatch;
  onClose: () => void;
}) {
  const suggestedLoan = Math.max(
    100000,
    Math.min(1000000, college.total_4yr_net_fee_inr + college.hostel_fee_annual_inr * 4)
  );
  const [principal, setPrincipal] = useState(suggestedLoan);
  const [years, setYears] = useState(7);
  const annualRate = 8.5;
  const r = annualRate / 12 / 100;
  const n = years * 12;
  const emi = Math.round(
    (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Calculator className="h-5 w-5 text-[#B47B2B]" />
            <span>
              {lang === "hi"
                ? "PM-Vidyalaxmi शिक्षा ऋण व EMI अनुमान"
                : "PM-Vidyalaxmi Loan & EMI Estimator"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-[#1E6B52]/40 bg-[#1E6B52]/10 p-3.5 text-xs font-semibold text-[#1E6B52] dark:text-emerald-300">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Collateral-Free PM-Vidyalaxmi Eligible ({college.short_name})</span>
            </div>
            <p className="mt-1 font-normal">
              Up to ₹7.5L–₹10L collateral-free education loan support with 3% interest subvention for eligible income slabs.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-sm font-bold">
              <span>Loan Amount (4-Yr Fee + Hostel)</span>
              <span>₹{principal.toLocaleString("en-IN")}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={1200000}
              step={25000}
              value={principal}
              onChange={(e) => setPrincipal(Number(e.target.value))}
              className="mt-2 w-full accent-[#B47B2B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-bold">
              <span>Repayment Tenure (Post-Course)</span>
              <span>{years} Years @ {annualRate}% p.a.</span>
            </div>
            <input
              type="range"
              min={4}
              max={10}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="mt-2 w-full accent-[#2C1810]"
            />
          </div>

          <div className="rounded-2xl bg-[#2C1810] p-4 text-center text-[#FFFDF9]">
            <span className="text-xs uppercase tracking-wider text-[#D4A359]">
              Estimated Monthly EMI
            </span>
            <p className="mt-1 text-2xl font-extrabold">
              ₹{emi.toLocaleString("en-IN")} / month
            </p>
            <p className="mt-1 text-xs text-white/75">
              Expected Starting Salary at {college.short_name}: ₹
              {Math.round((college.nirf_median_package_lpa * 100000) / 12).toLocaleString(
                "en-IN"
              )}
              /month
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BranchRealityModal({
  lang,
  branchCode,
  planB,
  onClose,
}: {
  lang: Language;
  branchCode: string;
  planB: PlanBPathway;
  onClose: () => void;
}) {
  const info = BRANCH_REALITY_INFO[branchCode] ?? BRANCH_REALITY_INFO.CSE;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
          <div className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="h-5 w-5 text-[#B47B2B]" />
            <span>{info.title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm">
          <div className="rounded-xl bg-[#F6F1E7] p-3.5 dark:bg-[#140D0A]">
            <p className="text-xs font-bold uppercase text-[#B47B2B]">
              Core Curriculum Focus
            </p>
            <p className="mt-1 font-medium">{info.curriculum_en}</p>
          </div>
          <div className="rounded-xl bg-[#F6F1E7] p-3.5 dark:bg-[#140D0A]">
            <p className="text-xs font-bold uppercase text-[#B47B2B]">
              Primary Career Roles
            </p>
            <p className="mt-1 font-medium">{info.roles_en}</p>
          </div>
          <div className="rounded-xl bg-[#1E6B52]/10 p-3.5 text-[#1E6B52] dark:text-emerald-300">
            <p className="text-xs font-bold uppercase">
              Realistic Starting Salary in India
            </p>
            <p className="mt-1 text-base font-extrabold">{info.salary_range_en}</p>
          </div>
          <div className="rounded-xl border border-[#B47B2B]/40 bg-[#FFFDF9] p-3.5 dark:bg-[#140D0A]">
            <p className="text-xs font-bold uppercase text-[#B47B2B]">
              {lang === "hi" ? "Plan-B सुरक्षित विकल्प" : "Plan-B Alternative Shield"}
            </p>
            <p className="mt-1 font-semibold">
              {lang === "hi" ? planB.pathway_hi : planB.pathway_en} •{" "}
              {planB.backup_college}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
