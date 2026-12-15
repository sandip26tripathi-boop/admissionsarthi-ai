"use client";

import { useState } from "react";
import {
  Briefcase,
  CheckSquare,
  Lock,
  Rocket,
  Square,
  Target,
} from "lucide-react";
import { CollegeMatch, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { pickLang } from "@/lib/lang-utils";
import { getBranchRoadmap } from "@/lib/mock-data";

interface PlacementLaunchpadProps {
  lang: Language;
  confirmedCollege: CollegeMatch | null;
  onGoToDesk: () => void;
}

const DEFAULT_CHECKLIST = [
  "Create GitHub + LinkedIn Verified Student Profile",
  "Complete 150+ DSA / Core Engineering Problems by Sem 3",
  "Ship 2 Live Capstone / Hardware Projects",
  "Complete 1 Paid or AICTE-Verified Summer Internship (Sem 6)",
  "Clear 5 Full-Length Mock Technical & HR Interviews",
];

export function PlacementLaunchpad({
  lang,
  confirmedCollege,
  onGoToDesk,
}: PlacementLaunchpadProps) {
  const copy = t(lang).launchpad;
  const [checkedItems, setCheckedItems] = useState<string[]>([DEFAULT_CHECKLIST[0]]);
  const [internships, setInternships] = useState([
    {
      id: "int-1",
      title: "AICTE Virtual / Summer Skill Internship",
      targetSem: "Sem 4",
      status: "Planned",
    },
    {
      id: "int-2",
      title: "Industry PPO Summer Internship (8 Weeks)",
      targetSem: "Sem 6",
      status: "Target",
    },
  ]);

  if (!confirmedCollege) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          {copy.lockedTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
          {copy.lockedDesc}
        </p>
        <button
          type="button"
          onClick={onGoToDesk}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Rocket className="h-4 w-4" />
          <span>{copy.goToDeskBtn}</span>
        </button>
      </div>
    );
  }

  const roadmap = getBranchRoadmap(confirmedCollege.branch_code);
  const readinessPct = Math.round(
    (checkedItems.length / DEFAULT_CHECKLIST.length) * 100
  );

  const toggleCheck = (item: string) => {
    setCheckedItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const cycleInternshipStatus = (id: string) => {
    const order = ["Planned", "Applied", "Completed"];
    setInternships((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = order[(order.indexOf(item.status) + 1) % order.length] ?? "Planned";
        return { ...item, status: next };
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-600 to-blue-700 p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Rocket className="h-3.5 w-3.5" />
              {copy.title}
            </span>
            <h2 className="mt-2 text-xl font-bold">{confirmedCollege.name_en}</h2>
            <p className="text-sm text-emerald-100">
              {copy.confirmedCollege}: {confirmedCollege.branch_name} (Target Median: ₹
              {confirmedCollege.nirf_median_package_lpa} LPA)
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur-sm">
            <div className="text-xs font-medium text-emerald-100">
              {copy.readinessScore}
            </div>
            <div className="text-2xl font-extrabold">{readinessPct}%</div>
          </div>
        </div>
      </div>

      {/* Checklist + Internship Tracker */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-blue-600" />
            {copy.checklistTitle}
          </h3>
          <div className="mt-4 space-y-2.5">
            {DEFAULT_CHECKLIST.map((item) => {
              const done = checkedItems.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleCheck(item)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left text-xs font-medium transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                >
                  {done ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={
                      done
                        ? "text-slate-400 line-through"
                        : "text-slate-800 dark:text-slate-200"
                    }
                  >
                    {item}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Briefcase className="h-4 w-4 text-emerald-600" />
            {copy.internshipTitle}
          </h3>
          <div className="mt-4 space-y-3">
            {internships.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Timeline: {item.targetSem}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => cycleInternshipStatus(item.id)}
                  className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800"
                >
                  {item.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8-Semester Roadmap */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {copy.roadmapTitle} ({confirmedCollege.branch_code})
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roadmap.map((sem) => (
            <div
              key={sem.semester}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
                Sem {sem.semester}
              </span>
              <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                {pickLang(lang, sem.title_en, sem.title_hi, sem.title_bho)}
              </h4>
              <div className="mt-2 flex flex-wrap gap-1">
                {sem.skills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                  >
                    {sk}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                Goal: {sem.target_milestone}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
