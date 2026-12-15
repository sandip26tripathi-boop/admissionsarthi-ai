"use client";

import { useState } from "react";
import { Check, Scale } from "lucide-react";
import { CollegeMatch, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface CollegeComparatorProps {
  lang: Language;
  colleges: CollegeMatch[];
}

export function CollegeComparator({ lang, colleges }: CollegeComparatorProps) {
  const copy = t(lang).compare;
  const [selectedIds, setSelectedIds] = useState<string[]>(
    colleges.slice(0, 3).map((c) => c.id)
  );

  const toggleCollege = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const compared = colleges.filter((c) => selectedIds.includes(c.id));

  const rows: {
    label: string;
    render: (c: CollegeMatch) => string;
  }[] = [
    {
      label: copy.total4YrFee,
      render: (c) => `₹${c.total_4yr_net_fee_inr.toLocaleString("en-IN")}`,
    },
    {
      label: copy.medianPkg,
      render: (c) => `₹${c.nirf_median_package_lpa} LPA`,
    },
    {
      label: copy.highestPkg,
      render: (c) => `₹${c.highest_package_lpa} LPA`,
    },
    {
      label: copy.placementPct,
      render: (c) => `${c.three_year_placement_pct}%`,
    },
    {
      label: copy.roiRatio,
      render: (c) => `${c.roi_score}%`,
    },
    {
      label: copy.probability,
      render: (c) => `${c.match_probability_pct}%`,
    },
    {
      label: copy.tfwSupport,
      render: (c) => (c.tfw_seats_available || c.mmvy_eligible ? "Yes" : "Limited"),
    },
    {
      label: copy.clcSeats,
      render: (c) => `${c.vacant_seats_spot_clc} seats`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {copy.title}
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {copy.subtitle}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {colleges.map((col) => {
            const active = selectedIds.includes(col.id);
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => toggleCollege(col.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" />}
                <span>
                  {col.short_name} ({col.branch_code})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60">
              <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {copy.metricLabel}
              </th>
              {compared.map((col) => (
                <th
                  key={col.id}
                  className="p-4 text-sm font-bold text-slate-900 dark:text-white"
                >
                  <div>{col.short_name}</div>
                  <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {col.branch_code} • {col.counselling_authority}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="p-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {row.label}
                </td>
                {compared.map((col) => (
                  <td
                    key={col.id}
                    className="p-4 font-bold text-slate-900 dark:text-slate-100"
                  >
                    {row.render(col)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
