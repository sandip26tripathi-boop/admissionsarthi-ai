"use client";

import { useState } from "react";
import { CalendarClock, CheckCircle2, ExternalLink, FileText } from "lucide-react";
import { ExamItem, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { pickLang } from "@/lib/lang-utils";

interface ExamRadarProps {
  lang: Language;
  exams: ExamItem[];
}

export function ExamRadar({ lang, exams }: ExamRadarProps) {
  const copy = t(lang).exams;
  const [filter, setFilter] = useState<"all" | "eligible" | "closing_soon">("all");

  const filtered = exams.filter((ex) => {
    if (filter === "eligible") return ex.eligible;
    if (filter === "closing_soon") return ex.status === "closing_soon";
    return true;
  });

  const getDaysRemaining = (deadline: string) => {
    const diff = new Date(deadline).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {copy.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", copy.filterAll],
              ["eligible", copy.filterEligible],
              ["closing_soon", copy.filterClosing],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((exam) => {
          const daysLeft = getDaysRemaining(exam.registration_deadline);
          const isClosing = exam.status === "closing_soon";

          return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {exam.conducting_body} • {exam.exam_level}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      {pickLang(lang, exam.name_en, exam.name_hi, exam.name_bho)}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      exam.eligible
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {exam.eligible ? copy.eligibleTag : copy.notEligibleTag}
                  </span>
                </div>

                <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  {pickLang(
                    lang,
                    exam.eligibility_reason_en,
                    exam.eligibility_reason_hi,
                    exam.eligibility_reason_bho
                  )}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">
                      {copy.deadline}
                    </span>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <CalendarClock
                        className={`h-4 w-4 ${
                          isClosing ? "text-rose-600" : "text-blue-600 dark:text-blue-400"
                        }`}
                      />
                      <span>{exam.registration_deadline}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          isClosing
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {daysLeft} {copy.daysLeft}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <span className="text-slate-500 dark:text-slate-400">
                      {copy.feeGen} / {copy.feeReserved}
                    </span>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      ₹{exam.application_fee_gen} / ₹{exam.application_fee_reserved}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <FileText className="h-3.5 w-3.5" />
                    {copy.requiredDocs}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {exam.required_docs.map((doc) => (
                      <span
                        key={doc}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  {copy.examDate}:{" "}
                  <strong className="text-slate-800 dark:text-slate-100">
                    {exam.exam_date}
                  </strong>
                </span>
                <a
                  href={exam.official_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <span>{copy.applyLink}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
