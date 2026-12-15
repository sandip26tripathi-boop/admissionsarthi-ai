"use client";

import { useState } from "react";
import { CalendarClock, CheckCircle2, ExternalLink, FileText } from "lucide-react";
import { ExamItem, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{copy.title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>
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
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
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
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      {exam.conducting_body} • {exam.exam_level}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900">
                      {lang === "hi" ? exam.name_hi : exam.name_en}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      exam.eligible
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {exam.eligible ? copy.eligibleTag : copy.notEligibleTag}
                  </span>
                </div>

                <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {lang === "hi" ? exam.eligibility_reason_hi : exam.eligibility_reason_en}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <span className="text-slate-500">{copy.deadline}</span>
                    <div className="mt-1 flex items-center gap-1.5 font-bold text-slate-900">
                      <CalendarClock
                        className={`h-4 w-4 ${
                          isClosing ? "text-rose-600" : "text-blue-600"
                        }`}
                      />
                      <span>{exam.registration_deadline}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          isClosing
                            ? "bg-rose-100 text-rose-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {daysLeft} {copy.daysLeft}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <span className="text-slate-500">
                      {copy.feeGen} / {copy.feeReserved}
                    </span>
                    <p className="mt-1 font-bold text-slate-900">
                      ₹{exam.application_fee_gen} / ₹{exam.application_fee_reserved}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <FileText className="h-3.5 w-3.5" />
                    {copy.requiredDocs}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {exam.required_docs.map((doc) => (
                      <span
                        key={doc}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  {copy.examDate}: <strong className="text-slate-800">{exam.exam_date}</strong>
                </span>
                <a
                  href={exam.official_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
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
