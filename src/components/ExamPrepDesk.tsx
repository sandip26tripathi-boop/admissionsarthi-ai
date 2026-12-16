"use client";

import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  SearchCheck,
  SkipForward,
  X,
} from "lucide-react";
import {
  AutoAdmissionResult,
  ExamCalendarEntry,
  Language,
  StudentProfile,
} from "@/types/edupath";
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
  // Empty initial decisions: never pre-mark exams as "agreed"
  const [decisions, setDecisions] = useState<Record<string, "agreed" | "skipped">>({});
  const [summaryExam, setSummaryExam] = useState<ExamCalendarEntry | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [rollNumber, setRollNumber] = useState("");
  const [selectedExamCode, setSelectedExamCode] = useState(
    result.trackedExams[0]?.code ?? "JEE_MAIN_2027"
  );
  const [fetching, setFetching] = useState(false);
  const [outreachSending, setOutreachSending] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const isMpHomeOutreach =
    student.preferred_region === "home_state" &&
    (!student.state || student.state === "Madhya Pradesh");

  const homeOutreachEntry: ExamCalendarEntry = {
    id: "outreach-mp-private",
    code: isMpHomeOutreach ? "MP_AUTONOMOUS_OUTREACH" : "STATE_PRIVATE_OUTREACH",
    name_en: isMpHomeOutreach
      ? copy.mpOutreachTitle
      : `${student.state} ${copy.otherHomeOutreachSuffix}`,
    name_hi: isMpHomeOutreach
      ? copy.mpOutreachTitle
      : `${student.state} ${copy.otherHomeOutreachSuffix}`,
    conducting_body: isMpHomeOutreach
      ? "LNCT • Medicaps • Oriental (MP Direct Outreach)"
      : `${student.state} Top Autonomous & Private Institutes`,
    registration_start: "2026-11-01",
    registration_deadline: "Rolling Spot / Direct Merit",
    exam_date: "Direct AI Profile Dispatch",
    exam_fee_gen: 0,
    exam_fee_reserved: 0,
    admit_card_status_en:
      "AI Agent emailed your verified profile, marks & TFW/MMVY scholarship inquiry to LNCT, Medicaps & Oriental admission cells.",
    admit_card_status_hi:
      "AI एजेंट ने आपका सत्यापित प्रोफाइल व TFW/MMVY छात्रवृत्ति अनुरोध LNCT, Medicaps और Oriental एडमिशन सेल को ईमेल कर दिया है।",
    exam_city_hint: "Bhopal / Indore",
    cutoff_window_note: "TFW & Direct Merit",
    official_url: "https://dte.mponline.gov.in/",
  };

  const handleAgreeAndProceed = async (exam: ExamCalendarEntry) => {
    const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
    setDecisions((prev) => ({ ...prev, [exam.code]: "agreed" }));
    setSummaryExam(exam);

    // Simultaneously open the real official exam/university portal in a new tab
    window.open(exam.official_url, "_blank", "noopener,noreferrer");

    await Promise.allSettled([
      fetch("/api/exams/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          studentName: student.full_name,
          studentEmail: student.email,
          examCode: exam.code,
          examName: examTitle,
          decision: "agreed",
        }),
      }),
      fetch("/api/notifications/trigger", {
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
          details: `Student agreed to proceed on ${examTitle} official portal (${exam.official_url}). Admit Card Radar armed.`,
        }),
      }),
    ]);
  };

  const handleHomeStateOutreach = async () => {
    setOutreachSending(true);
    try {
      setDecisions((prev) => ({ ...prev, [homeOutreachEntry.code]: "agreed" }));
      setSummaryExam(homeOutreachEntry);

      const recipients = isMpHomeOutreach
        ? [
            { id: "lnct-bhopal", email: "admissions@lnct.ac.in", name: "LNCT Group Bhopal" },
            { id: "medicaps-indore", email: "admissions@medicaps.ac.in", name: "Medicaps University Indore" },
            { id: "oriental-bhopal", email: "admissions@oriental.ac.in", name: "Oriental Group Bhopal" },
          ]
        : [
            {
              id: "state-autonomous",
              email: "admissions@state-engineering.edu.in",
              name: `${student.state} Autonomous Institutes`,
            },
          ];

      await Promise.allSettled([
        ...recipients.map((inst) =>
          fetch("/api/outreach/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              collegeId: inst.id,
              recipientEmail: inst.email,
              subject: `Verified Seat & TFW/MMVY Scholarship Inquiry (${result.sarthiApplicationId}) — ${student.full_name}`,
              body: `Student: ${student.full_name} | Category: ${student.category} | Home State: ${student.state} | Branches: ${student.preferred_branches.join(", ")} | Quotas: ${result.unlockedQuotas.join(", ")}. Please share direct merit / scholarship seat availability.`,
            }),
          })
        ),
        fetch("/api/exams/decision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sarthiApplicationId: result.sarthiApplicationId,
            studentName: student.full_name,
            studentEmail: student.email,
            examCode: homeOutreachEntry.code,
            examName: homeOutreachEntry.name_en,
            decision: "agreed",
          }),
        }),
        fetch("/api/notifications/trigger", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sarthiApplicationId: result.sarthiApplicationId,
            milestone: "Exam Form Ready for Agree/Skip",
            studentName: student.full_name,
            studentEmail: student.email,
            studentPhone: student.phone,
            parentEmail: student.parent_email,
            parentPhone: student.parent_phone,
            details: `Direct AI Seat & Scholarship Outreach emails dispatched to ${recipients.map((r) => r.name).join(", ")}.`,
          }),
        }),
      ]);
    } finally {
      setOutreachSending(false);
    }
  };

  const handleSkipExam = async (exam: ExamCalendarEntry) => {
    const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
    setDecisions((prev) => ({ ...prev, [exam.code]: "skipped" }));

    await fetch("/api/exams/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sarthiApplicationId: result.sarthiApplicationId,
        studentName: student.full_name,
        studentEmail: student.email,
        examCode: exam.code,
        examName: examTitle,
        decision: "skipped",
      }),
    }).catch(() => null);
  };

  const handleCopyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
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

  const preFilledSummaryRows: [string, string][] = [
    ["Candidate Name", student.full_name],
    ["Date of Birth", student.dob],
    ["Gender", student.gender],
    ["Student Mobile", student.phone],
    ["Student Email", student.email],
    ["Parent Mobile", student.parent_phone],
    ["Parent Email", student.parent_email],
    ["Domicile State", student.state],
    ["Category", student.category],
    [
      "Class 12th Status",
      student.class_12_status === "passed"
        ? `Passed (${student.pcm_percent ?? 0}% PCM)`
        : `Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${student.class_12_expected_percent ?? 0}%)`,
    ],
    ["Preferred Branches", student.preferred_branches.join(", ")],
  ];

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

      {/* Currently Open / Active Exam Card(s) Only */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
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

                  {decision === "agreed" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {copy.agreedTag}
                    </span>
                  ) : decision === "skipped" ? (
                    <span className="rounded-full bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#2C1810]/70">
                      {copy.skippedTag}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[#B47B2B]/50 bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#2C1810] dark:bg-[#140D0A] dark:text-[#D4A359]">
                      {copy.actionRequiredBadge}
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-[15px]">
                  <div className="rounded-xl bg-[#F6F1E7] p-3 dark:bg-[#140D0A]">
                    <span className="text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Registration Deadline
                    </span>
                    <p className="font-bold">{exam.registration_deadline}</p>
                  </div>
                  <div className="rounded-xl bg-[#F6F1E7] p-3 dark:bg-[#140D0A]">
                    <span className="text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Official Fee
                    </span>
                    <p className="font-bold">
                      {fee === 0
                        ? copy.freeFeeLabel
                        : `₹${fee.toLocaleString("en-IN")}`}
                    </p>
                  </div>
                </div>

                {decision === "agreed" && (
                  <div className="mt-4 rounded-xl border border-[#1E6B52]/30 bg-[#1E6B52]/10 p-3.5 text-[15px] text-[#1E6B52] dark:text-emerald-300">
                    <div className="flex items-center gap-2 font-bold">
                      <BellRing className="h-4 w-4 shrink-0" />
                      <span>{copy.admitCardLabel}</span>
                    </div>
                    <p className="mt-1 text-sm">{admitText}</p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
                <button
                  type="button"
                  onClick={() => handleAgreeAndProceed(exam)}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2C1810] px-4 py-2 text-sm font-bold text-[#FFFDF9] transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                >
                  <span>{copy.agreeBtn}</span>
                  <ExternalLink className="h-4 w-4 text-[#D4A359] dark:text-[#140D0A]" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSkipExam(exam)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-2 text-sm font-semibold text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>{copy.skipBtn}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* Dedicated Home State Direct AI Outreach Card (e.g., MP Top Autonomous & Private Institutes) */}
        {student.preferred_region === "home_state" && (
          <div className="flex flex-col justify-between rounded-3xl border-2 border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-md dark:border-[#B47B2B]/40 dark:bg-[#221611] lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-bold uppercase tracking-wider text-[#B47B2B]">
                    {homeOutreachEntry.conducting_body}
                  </span>
                  <h2 className="mt-1 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    {homeOutreachEntry.name_en}
                  </h2>
                </div>

                {decisions[homeOutreachEntry.code] === "agreed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {copy.agreedOutreachTag}
                  </span>
                ) : decisions[homeOutreachEntry.code] === "skipped" ? (
                  <span className="rounded-full bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#2C1810]/70">
                    {copy.skippedTag}
                  </span>
                ) : (
                  <span className="rounded-full border border-[#B47B2B]/50 bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#2C1810] dark:bg-[#140D0A] dark:text-[#D4A359]">
                    {copy.actionRequiredBadge}
                  </span>
                )}
              </div>

              <p className="mt-3 text-[15px] leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/85">
                {copy.mpOutreachSubtitle}
              </p>

              {decisions[homeOutreachEntry.code] === "agreed" && (
                <div className="mt-4 rounded-xl border border-[#1E6B52]/30 bg-[#1E6B52]/10 p-3.5 text-[15px] text-[#1E6B52] dark:text-emerald-300">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {lang === "hi"
                        ? homeOutreachEntry.admit_card_status_hi
                        : homeOutreachEntry.admit_card_status_en}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
              <button
                type="button"
                disabled={outreachSending}
                onClick={handleHomeStateOutreach}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] transition hover:bg-[#3E2318] disabled:opacity-60 dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                {outreachSending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Dispatching AI Outreach...</span>
                  </>
                ) : (
                  <span>{copy.mpOutreachBtn}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSkipExam(homeOutreachEntry)}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-2 text-sm font-semibold text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              >
                <SkipForward className="h-4 w-4" />
                <span>{copy.skipBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Calm Single-Line Future Stages Notice */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] px-5 py-3.5 text-[15px] font-medium text-[#2C1810]/80 dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]/85">
        <Info className="h-5 w-5 shrink-0 text-[#B47B2B]" />
        <span>{copy.futureNotice}</span>
      </div>

      {/* Roll Number Auto-Fetch Result Card */}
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

      {/* Pre-Filled Application Summary Modal with 1-Click Copy Buttons */}
      {summaryExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <div>
                <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                  {copy.summaryModalTitle}
                </h3>
                <p className="text-xs font-semibold text-[#B47B2B]">
                  {lang === "hi" ? summaryExam.name_hi : summaryExam.name_en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSummaryExam(null)}
                className="rounded-lg p-1.5 text-[#2C1810]/60 hover:bg-[#F6F1E7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {preFilledSummaryRows.map(([label, value]) => {
                const isCopied = copiedField === label;
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-2.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
                  >
                    <div className="min-w-0">
                      <span className="block text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                        {label}
                      </span>
                      <span className="font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                        {value}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyValue(label, value)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#E5D9C5] bg-white px-3 py-1 text-xs font-bold text-[#2C1810] hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#1E6B52]" />
                          <span>{copy.copiedFieldBtn}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#B47B2B]" />
                          <span>{copy.copyFieldBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end gap-2.5 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
              <a
                href={summaryExam.official_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2C1810] px-4 py-2 text-sm font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <span>{copy.openPortalAgainBtn}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      )}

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
