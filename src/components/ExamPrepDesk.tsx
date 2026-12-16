"use client";

import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Loader2,
  SearchCheck,
  SkipForward,
  X,
} from "lucide-react";
import { AutoAdmissionResult, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface ExamPrepDeskProps {
  lang: Language;
  student: StudentProfile;
  result: AutoAdmissionResult;
  onResultFetched: (percentile: number, crlRank: number) => Promise<void>;
}

export function ExamPrepDesk({
  lang,
  student,
  result,
  onResultFetched,
}: ExamPrepDeskProps) {
  const copy = t(lang).examDesk;
  const [decisions, setDecisions] = useState<Record<string, "agreed" | "skipped">>({});
  const [rollNumber, setRollNumber] = useState("");
  const [selectedExamCode, setSelectedExamCode] = useState(
    result.trackedExams[0]?.code ?? "JEE_MAIN_2027"
  );
  const [fetching, setFetching] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const handleDecision = async (
    examCode: string,
    examName: string,
    choice: "agreed" | "skipped"
  ) => {
    setDecisions((prev) => ({ ...prev, [examCode]: choice }));
    if (choice === "agreed") {
      await fetch("/api/notifications/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          milestone: "Admit Card Out",
          studentName: student.full_name,
          studentEmail: student.email,
          studentPhone: student.phone,
          parentEmail: student.parent_email,
          parentPhone: student.parent_phone,
          details: `Student agreed for ${examName}. Admit Card & Exam City Radar armed.`,
        }),
      }).catch(() => null);
    }
  };

  const handleFetchResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim()) return;
    setFetching(true);
    try {
      const res = await fetch("/api/exams/fetch-result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          studentName: student.full_name,
          examCode: selectedExamCode,
          rollNumber: rollNumber.trim(),
          dob: student.dob,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          percentile: number;
          crlRank: number;
        };
        await onResultFetched(data.percentile, data.crlRank);
      }
    } finally {
      setFetching(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header Banner — Zero Premature College Seat Shown */}
      <section className="rounded-3xl border border-[#B47B2B]/40 bg-[#2C1810] p-6 text-[#FFFDF9] shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B47B2B]/25 px-3.5 py-1 text-sm font-bold text-[#D4A359] ring-1 ring-[#B47B2B]/50">
              <CalendarClock className="h-4 w-4" />
              {copy.badge}
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-mono text-sm font-bold text-[#FFFDF9]">
              {result.sarthiApplicationId}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowLogsModal(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ClipboardList className="h-4 w-4 text-[#D4A359]" />
            <span>{t(lang).counsellingDesk.viewLogsBtn}</span>
          </button>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
          {copy.title}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-[#F6F1E7]/85">
          {copy.subtitle}
        </p>
      </section>

      {/* Matched Exam Drafts with Agree / Skip + Admit Card Alert */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {result.trackedExams.map((exam) => {
          const decision = decisions[exam.code];
          const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
          const admitText =
            lang === "hi" ? exam.admit_card_status_hi : exam.admit_card_status_en;
          const fee =
            student.category === "GEN" && student.gender !== "Female"
              ? exam.exam_fee_gen
              : exam.exam_fee_reserved;

          return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold uppercase tracking-wider text-[#B47B2B]">
                      {exam.conducting_body}
                    </span>
                    <h2 className="mt-1 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                      {examTitle}
                    </h2>
                  </div>

                  {decision === "agreed" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {copy.agreedTag}
                    </span>
                  )}
                  {decision === "skipped" && (
                    <span className="rounded-full bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#2C1810]/70">
                      {copy.skippedTag}
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-[15px]">
                  <div className="rounded-xl bg-[#F6F1E7] p-3 dark:bg-[#140D0A]">
                    <span className="text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Deadline
                    </span>
                    <p className="font-bold">{exam.registration_deadline}</p>
                  </div>
                  <div className="rounded-xl bg-[#F6F1E7] p-3 dark:bg-[#140D0A]">
                    <span className="text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Official Fee
                    </span>
                    <p className="font-bold">₹{fee.toLocaleString("en-IN")}</p>
                  </div>
                </div>

                {decision === "agreed" && (
                  <div className="mt-4 rounded-xl border border-[#1E6B52]/30 bg-[#1E6B52]/10 p-3.5 text-[15px] text-[#1E6B52] dark:text-emerald-300">
                    <div className="flex items-center gap-2 font-bold">
                      <BellRing className="h-4 w-4 shrink-0" />
                      <span>{copy.admitCardLabel}</span>
                    </div>
                    <p className="mt-1 text-sm">{admitText}</p>
                    <p className="mt-0.5 text-xs opacity-85">
                      Exam City: {exam.exam_city_hint}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
                <button
                  type="button"
                  onClick={() => handleDecision(exam.code, examTitle, "agreed")}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2C1810] px-4 py-2 text-sm font-bold text-[#FFFDF9] transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#D4A359] dark:text-[#140D0A]" />
                  <span>{copy.agreeBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision(exam.code, examTitle, "skipped")}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-2 text-sm font-semibold text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>{copy.skipBtn}</span>
                </button>

                <a
                  href={exam.official_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Official Exam Portal"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#E5D9C5] px-3 text-[#2C1810] hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:text-[#D4A359]"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Roll Number Auto-Fetch Result Card -> Transitions to Mode B Counselling */}
      <section className="rounded-3xl border-2 border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-md dark:border-[#B47B2B]/40 dark:bg-[#221611] sm:p-8">
        <div className="flex items-center gap-2.5">
          <SearchCheck className="h-6 w-6 text-[#B47B2B]" />
          <h2 className="text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-2xl">
            {copy.rollCardTitle}
          </h2>
        </div>
        <p className="mt-2 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
          {copy.rollCardDesc}
        </p>

        <form
          onSubmit={handleFetchResult}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <select
            value={selectedExamCode}
            onChange={(e) => setSelectedExamCode(e.target.value)}
            className="min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          >
            {result.trackedExams.map((ex) => (
              <option key={ex.code} value={ex.code}>
                {ex.name_en}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            placeholder={copy.rollPlaceholder}
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            className="min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />

          <button
            type="submit"
            disabled={fetching}
            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#1E6B52] px-5 py-2.5 text-base font-bold text-white transition hover:bg-[#185641] disabled:opacity-60"
          >
            {fetching ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{copy.fetchingBtn}</span>
              </>
            ) : (
              <span>{copy.fetchResultBtn}</span>
            )}
          </button>
        </form>
      </section>

      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {t(lang).counsellingDesk.logsModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="rounded-lg p-1.5 text-[#2C1810]/60 hover:bg-[#F6F1E7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {result.proofLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-4 text-[15px] dark:border-[#3A251B] dark:bg-[#140D0A]"
                >
                  <div className="flex items-center justify-between font-bold text-[#2C1810] dark:text-[#D4A359]">
                    <span>{log.engine}</span>
                    <span className="font-mono text-xs opacity-65">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
                    {lang === "hi" ? log.action_hi : log.action_en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
