"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Info,
  Loader2,
  SearchCheck,
  SkipForward,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AutoAdmissionResult,
  DocumentItem,
  ExamCalendarEntry,
  Language,
  ResultStatus,
  StudentProfile,
  SubmittedApplicationRecord,
} from "@/types/edupath";
import { t } from "@/lib/i18n";
import { PortalAutoFillModal } from "@/components/PortalAutoFillModal";
import { TelegramAlertsCard } from "@/components/TelegramAlertsCard";
import {
  SakhiShieldBanner,
  TargetScoreGoalCard,
} from "@/components/TargetAndSakhiBanners";
import { TentativePreviewSection } from "@/components/TentativePreviewSection";

const PRIVATE_UNIVERSITY_EMAILS: Record<string, string> = {
  VITEEE_2027: "ugadmission@vit.ac.in",
  SRMJEEE_2027: "admissions@srmist.edu.in",
  MET_2027: "admissions@manipal.edu",
  AEEE_2027: "admissions@amrita.edu",
  KIITEE_2027: "admission@kiit.ac.in",
};

interface ExamPrepDeskProps {
  lang: Language;
  student: StudentProfile;
  documents: DocumentItem[];
  result: AutoAdmissionResult;
  firebaseUid?: string | null;
  agreedCodes: string[];
  onUpdateAgreedCodes: (codes: string[]) => void;
  onUpdateTelegramChatId?: (chatId: string) => void;
  onResultFetched: (
    percentile: number,
    crlRank: number,
    class12PcmPercent?: number | null
  ) => Promise<void>;
  onBackToHome: () => void;
  onWipeData?: () => Promise<void>;
}

export function ExamPrepDesk({
  lang,
  student,
  documents,
  result,
  firebaseUid,
  agreedCodes,
  onUpdateAgreedCodes,
  onUpdateTelegramChatId,
  onResultFetched,
  onBackToHome,
  onWipeData,
}: ExamPrepDeskProps) {
  const rootCopy = t(lang);
  const copy = rootCopy.examDesk;
  const [decisions, setDecisions] = useState<Record<string, "agreed">>({});
  const [skippedCodes, setSkippedCodes] = useState<string[]>([]);
  const [summaryExam, setSummaryExam] = useState<ExamCalendarEntry | null>(null);

  // Per-card Submitted Form / Roll Number & Result Tracker states
  const [appNumberInputs, setAppNumberInputs] = useState<Record<string, string>>({});
  const [trackedApps, setTrackedApps] = useState<
    Record<string, SubmittedApplicationRecord>
  >({});
  const [savingTrackCode, setSavingTrackCode] = useState<string | null>(null);
  const [resultStatusInputs, setResultStatusInputs] = useState<
    Record<string, ResultStatus>
  >({});
  const [percentileInputs, setPercentileInputs] = useState<Record<string, string>>({});
  const [rankInputs, setRankInputs] = useState<Record<string, string>>({});

  // Manual official result entry card (no roll-number auto-fetching)
  const [manualPercentile, setManualPercentile] = useState("");
  const [manualRank, setManualRank] = useState("");
  const [manualPcm, setManualPcm] = useState(
    student.pcm_percent !== null ? String(student.pcm_percent) : ""
  );
  const [manualScoreError, setManualScoreError] = useState<string | null>(null);
  const [selectedExamCode, setSelectedExamCode] = useState(
    result.trackedExams[0]?.code ?? "JEE_MAIN_2027"
  );
  const [fetching, setFetching] = useState(false);
  const [outreachSending, setOutreachSending] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);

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

  // Priority-ranked visible shortlist (never alphabetical, max 7 items total after skips)
  const activeExams = useMemo(() => {
    const visible = result.trackedExams.filter(
      (ex) => !skippedCodes.includes(ex.code)
    );
    return visible.slice(0, 7);
  }, [result.trackedExams, skippedCodes]);

  const showHomeOutreachCard =
    student.preferred_region === "home_state" &&
    !skippedCodes.includes(homeOutreachEntry.code);

  const handleAgreeAndProceed = async (exam: ExamCalendarEntry) => {
    const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
    setDecisions((prev) => ({ ...prev, [exam.code]: "agreed" }));
    if (!agreedCodes.includes(exam.code)) {
      onUpdateAgreedCodes([...agreedCodes, exam.code]);
    }
    setSummaryExam(exam);

    window.open(exam.official_url, "_blank", "noopener,noreferrer");

    const privateEmail = PRIVATE_UNIVERSITY_EMAILS[exam.code];
    const academicSummary =
      student.class_12_status === "passed"
        ? `12th Passed (${student.pcm_percent ?? 0}% PCM)`
        : `12th Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${
            student.class_12_expected_percent ?? 0
          }%)`;

    const calls: Promise<unknown>[] = [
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
      fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestone: "agree_proceed_clicked",
          sarthiApplicationId: result.sarthiApplicationId,
          student,
          targetCode: exam.code,
          targetName: examTitle,
          officialUrl: exam.official_url,
          recipientEmail: privateEmail,
        }),
      }),
    ];

    if (privateEmail) {
      calls.push(
        fetch("/api/outreach/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sarthiApplicationId: result.sarthiApplicationId,
            studentName: student.full_name,
            studentEmail: student.email,
            studentPhone: student.phone,
            state: student.state,
            category: student.category,
            incomeSlab: student.income_slab,
            academicSummary,
            preferredBranches: student.preferred_branches,
            budgetCapLabel: student.budget_cap || "Standard",
            collegeId: exam.code,
            collegeName: examTitle,
            recipientEmail: privateEmail,
          }),
        })
      );
    }

    await Promise.allSettled(calls);
  };

  const handleHomeStateOutreach = async () => {
    setOutreachSending(true);
    try {
      setDecisions((prev) => ({ ...prev, [homeOutreachEntry.code]: "agreed" }));
      if (!agreedCodes.includes(homeOutreachEntry.code)) {
        onUpdateAgreedCodes([...agreedCodes, homeOutreachEntry.code]);
      }
      setSummaryExam(homeOutreachEntry);

      const recipientEmails = isMpHomeOutreach
        ? [
            "admissions@lnct.ac.in",
            "admissions@medicaps.ac.in",
            "admissions@oriental.ac.in",
          ]
        : ["admissions@state-engineering.edu.in"];

      const academicSummary =
        student.class_12_status === "passed"
          ? `12th Passed (${student.pcm_percent ?? 0}% PCM)`
          : `12th Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${
              student.class_12_expected_percent ?? 0
            }%)`;

      await Promise.allSettled([
        ...recipientEmails.map((email) =>
          fetch("/api/outreach/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sarthiApplicationId: result.sarthiApplicationId,
              studentName: student.full_name,
              studentEmail: student.email,
              studentPhone: student.phone,
              state: student.state,
              category: student.category,
              incomeSlab: student.income_slab,
              academicSummary,
              preferredBranches: student.preferred_branches,
              budgetCapLabel: student.budget_cap || "Standard",
              collegeId: homeOutreachEntry.code,
              collegeName: homeOutreachEntry.name_en,
              recipientEmail: email,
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
      ]);
    } finally {
      setOutreachSending(false);
    }
  };

  const handleSkipOption = async (exam: ExamCalendarEntry) => {
    const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
    setSkippedCodes((prev) =>
      prev.includes(exam.code) ? prev : [...prev, exam.code]
    );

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

  const handleSaveRollTracker = async (
    exam: ExamCalendarEntry,
    statusOverride?: ResultStatus
  ) => {
    const appNo = (appNumberInputs[exam.code] ?? "").trim();
    if (!appNo) return;

    setSavingTrackCode(exam.code);
    try {
      const status =
        statusOverride ??
        resultStatusInputs[exam.code] ??
        "Awaiting Result";
      const pctVal = percentileInputs[exam.code]
        ? Number(percentileInputs[exam.code])
        : null;
      const rankVal = rankInputs[exam.code]
        ? Number(rankInputs[exam.code])
        : null;

      const res = await fetch("/api/results/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          studentName: student.full_name,
          studentEmail: student.email,
          examCode: exam.code,
          examName: lang === "hi" ? exam.name_hi : exam.name_en,
          applicationNumber: appNo,
          resultStatus: status,
          percentile: pctVal,
          rank: rankVal,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          record: SubmittedApplicationRecord;
        };
        setTrackedApps((prev) => ({
          ...prev,
          [exam.code]: data.record,
        }));
        void fetch("/api/agents/orchestrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            milestone: "roll_number_submitted",
            sarthiApplicationId: result.sarthiApplicationId,
            student,
            targetCode: exam.code,
            targetName: lang === "hi" ? exam.name_hi : exam.name_en,
            rollNumber: appNo,
            resultStatus: status,
            percentile: pctVal,
            rank: rankVal,
          }),
        }).catch(() => null);
      }
    } finally {
      setSavingTrackCode(null);
    }
  };

  const handleManualResultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualScoreError(null);

    const parsedPct = manualPercentile.trim()
      ? Number(manualPercentile.trim())
      : NaN;
    const parsedRank = manualRank.trim() ? Number(manualRank.trim()) : NaN;
    const parsedPcm = manualPcm.trim() ? Number(manualPcm.trim()) : null;

    if (Number.isNaN(parsedPct) || parsedPct <= 0 || parsedPct > 100) {
      setManualScoreError(
        lang === "hi"
          ? "कृपया 0 से 100 के बीच अपना आधिकारिक पर्सेंटाइल दर्ज करें।"
          : "Please enter a valid official percentile between 0 and 100."
      );
      return;
    }

    if (Number.isNaN(parsedRank) || parsedRank < 1) {
      setManualScoreError(
        lang === "hi"
          ? "कृपया अपनी वास्तविक CRL रैंक दर्ज करें (1 या अधिक)।"
          : "Please enter a valid official CRL Rank (1 or higher)."
      );
      return;
    }

    if (
      parsedPcm !== null &&
      (Number.isNaN(parsedPcm) || parsedPcm < 0 || parsedPcm > 100)
    ) {
      setManualScoreError(
        lang === "hi"
          ? "कक्षा 12वीं PCM % 0 से 100 के बीच होना चाहिए।"
          : "Class 12th PCM % must be between 0 and 100."
      );
      return;
    }

    setFetching(true);
    try {
      await onResultFetched(parsedPct, Math.round(parsedRank), parsedPcm);
    } finally {
      setFetching(false);
    }
  };

  const renderTrackerSection = (exam: ExamCalendarEntry) => {
    const tracked = trackedApps[exam.code];
    const isSaving = savingTrackCode === exam.code;
    const statusVal = resultStatusInputs[exam.code] ?? "Qualified";

    return (
      <div className="mt-4 space-y-3 rounded-2xl border border-[#1E6B52]/35 bg-[#1E6B52]/5 p-4 dark:bg-[#1E6B52]/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E6B52] dark:text-emerald-300">
            <BellRing className="h-4 w-4 shrink-0" />
            <span>{copy.admitCardLabel}</span>
          </div>
          {tracked && (
            <span className="rounded-full bg-[#1E6B52] px-2.5 py-0.5 text-xs font-bold text-white">
              ✓ {copy.rollSavedBadge}: {tracked.application_number}
            </span>
          )}
        </div>

        {/* Save Submitted Form / Roll Number */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder={copy.rollTrackerLabel}
            value={appNumberInputs[exam.code] ?? ""}
            onChange={(e) =>
              setAppNumberInputs((prev) => ({
                ...prev,
                [exam.code]: e.target.value,
              }))
            }
            className="min-h-[44px] flex-1 rounded-xl border border-[#E5D9C5] bg-white px-3.5 text-sm text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveRollTracker(exam, "Awaiting Result")}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1E6B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#185641] disabled:opacity-60"
          >
            {isSaving ? "..." : copy.rollSaveTrackBtn}
          </button>
        </div>

        {/* Record Result Status, Percentile & Rank */}
        {tracked && (
          <div className="space-y-2.5 border-t border-[#1E6B52]/20 pt-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[#2C1810] dark:text-[#D4A359]">
              {copy.recordResultTitle}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label={copy.resultStatusLabel}
                value={statusVal}
                onChange={(e) =>
                  setResultStatusInputs((prev) => ({
                    ...prev,
                    [exam.code]: e.target.value as ResultStatus,
                  }))
                }
                className="min-h-[42px] rounded-xl border border-[#E5D9C5] bg-white px-3 text-xs font-semibold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              >
                <option value="Qualified">Qualified</option>
                <option value="Passed">Passed</option>
                <option value="Not Qualified">Not Qualified</option>
              </select>

              <input
                type="number"
                step="0.01"
                placeholder={copy.resultPercentileLabel}
                value={percentileInputs[exam.code] ?? ""}
                onChange={(e) =>
                  setPercentileInputs((prev) => ({
                    ...prev,
                    [exam.code]: e.target.value,
                  }))
                }
                className="min-h-[42px] rounded-xl border border-[#E5D9C5] bg-white px-3 text-xs text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              />

              <input
                type="number"
                placeholder={copy.resultRankLabel}
                value={rankInputs[exam.code] ?? ""}
                onChange={(e) =>
                  setRankInputs((prev) => ({
                    ...prev,
                    [exam.code]: e.target.value,
                  }))
                }
                className="min-h-[42px] rounded-xl border border-[#E5D9C5] bg-white px-3 text-xs text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              />
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveRollTracker(exam, statusVal)}
              className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#2C1810] px-4 py-1.5 text-xs font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
            >
              {copy.recordResultBtn}
            </button>

            {tracked.next_step_alert_en && (
              <div className="rounded-xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-3 text-xs leading-relaxed text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
                <div className="flex items-start gap-2 font-bold text-[#B47B2B]">
                  <Award className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {lang === "hi"
                      ? tracked.next_step_alert_hi
                      : tracked.next_step_alert_en}
                  </span>
                </div>
                {(tracked.result_status === "Qualified" ||
                  tracked.result_status === "Passed") &&
                  tracked.rank && (
                    <button
                      type="button"
                      onClick={() =>
                        onResultFetched(
                          tracked.percentile ?? 92.5,
                          tracked.rank ?? 55000
                        )
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1E6B52] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#185641]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Open Ranked College Shortlist (Mode B)</span>
                    </button>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-7">
      {/* Top Back to Home Navigation + Banner */}
      <section className="rounded-3xl border border-[#B47B2B]/40 bg-[#2C1810] p-6 text-[#FFFDF9] shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-bold text-[#FFFDF9] transition hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4 text-[#D4A359]" />
              <span>{rootCopy.backToHomeBtn.replace("← ", "")}</span>
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B47B2B]/25 px-3.5 py-1 text-sm font-bold text-[#D4A359] ring-1 ring-[#B47B2B]/50">
              <CalendarClock className="h-4 w-4" />
              {copy.badge}
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-mono text-sm font-bold text-[#FFFDF9]">
              {result.sarthiApplicationId}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLogsModal(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <ClipboardList className="h-4 w-4 text-[#D4A359]" />
              <span>{rootCopy.counsellingDesk.viewLogsBtn}</span>
            </button>

            {onWipeData && (
              <button
                type="button"
                onClick={() => setShowWipeConfirm(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/70"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{lang === "hi" ? "डेटा हटाएं" : "Delete My Data & Account"}</span>
              </button>
            )}
          </div>

          {showWipeConfirm && onWipeData && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-400/60 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-100">
              <span>
                {lang === "hi"
                  ? "क्या आप वाकई अपना डेटा व खाता Supabase से स्थायी रूप से हटाना चाहते हैं?"
                  : "Permanently wipe your profile, documents, and alerts from Supabase?"}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowWipeConfirm(false)}
                  className="rounded-lg border border-white/20 px-3 py-1 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setShowWipeConfirm(false);
                    await onWipeData();
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
          {copy.title}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-[#F6F1E7]/85">
          {copy.subtitle}
        </p>

        {/* One-Window 4-Stage Single-Action Progress Bar (Zero Technical Jargon) */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          {rootCopy.counsellingDesk.stages.map((stLabel, idx) => {
            const hasTrackedRoll = Object.keys(trackedApps).length > 0;
            const isDone = idx === 0 || (idx === 1 && hasTrackedRoll);
            const isActive = (idx === 1 && !hasTrackedRoll) || (idx === 2 && hasTrackedRoll);
            return (
              <div
                key={stLabel}
                className={`rounded-2xl border px-3.5 py-2.5 text-xs font-bold ${
                  isDone
                    ? "border-emerald-400/50 bg-[#1E6B52]/30 text-emerald-100"
                    : isActive
                    ? "border-[#B47B2B] bg-[#B47B2B]/25 text-[#FFFDF9]"
                    : "border-white/15 bg-white/5 text-white/60"
                }`}
              >
                {isDone ? "✓ " : isActive ? "● " : "○ "}
                {stLabel}
              </div>
            );
          })}
        </div>
      </section>

      {/* Target Score Goal Card & Sakhi Women-in-Engineering Shield */}
      <TargetScoreGoalCard lang={lang} student={student} />
      <SakhiShieldBanner lang={lang} student={student} />

      {/* Priority-Ranked Open Applications Grid (Never Alphabetical + Skip Option) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {activeExams.map((exam, idx) => {
          const decision = decisions[exam.code];
          const examTitle = lang === "hi" ? exam.name_hi : exam.name_en;
          const fee =
            student.category === "GEN" && student.gender !== "Female"
              ? exam.exam_fee_gen
              : exam.exam_fee_reserved;
          const rankNumber = idx + 1;

          return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm transition hover:border-[#B47B2B]/60 dark:border-[#3A251B] dark:bg-[#221611]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-extrabold ${
                          rankNumber === 1
                            ? "bg-[#B47B2B] text-[#140D0A]"
                            : "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#3A251B]"
                        }`}
                      >
                        {rankNumber === 1
                          ? copy.rankBestMatchBadge
                          : `${copy.rankBadgePrefix}${rankNumber}`}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#B47B2B]">
                        {exam.conducting_body}
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                      {examTitle}
                    </h2>
                  </div>

                  {decision === "agreed" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {copy.agreedTag}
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

                {decision === "agreed" && renderTrackerSection(exam)}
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
                  onClick={() => handleSkipOption(exam)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-2 text-sm font-semibold text-[#2C1810] hover:bg-rose-50 hover:text-rose-700 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>{copy.skipBtn}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* Dedicated Home State Direct AI Outreach Card */}
        {showHomeOutreachCard && (
          <div className="flex flex-col justify-between rounded-3xl border-2 border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-md dark:border-[#B47B2B]/40 dark:bg-[#221611] lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#2C1810] px-3 py-0.5 text-xs font-extrabold text-[#D4A359]">
                      Home State Priority Outreach
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#B47B2B]">
                      {homeOutreachEntry.conducting_body}
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    {homeOutreachEntry.name_en}
                  </h2>
                </div>

                {decisions[homeOutreachEntry.code] === "agreed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {copy.agreedOutreachTag}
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

              {decisions[homeOutreachEntry.code] === "agreed" &&
                renderTrackerSection(homeOutreachEntry)}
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
                onClick={() => handleSkipOption(homeOutreachEntry)}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-2 text-sm font-semibold text-[#2C1810] hover:bg-rose-50 hover:text-rose-700 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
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

      {/* Stage 3: Unlocked Tentative / Previous-Year Cutoff Preview (No Fake Allotment) */}
      <TentativePreviewSection
        lang={lang}
        student={student}
        onJumpToManualEntry={() => {
          document
            .getElementById("roll-tracker-section")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Global Manual Official Result Entry Card */}
      <section
        id="roll-tracker-section"
        className="rounded-3xl border-2 border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-md dark:border-[#B47B2B]/40 dark:bg-[#221611] sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <SearchCheck className="h-6 w-6 text-[#B47B2B]" />
          <h2 className="text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-2xl">
            {copy.rollCardTitle}
          </h2>
        </div>
        <p className="mt-2 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
          {copy.rollCardDesc}
        </p>

        {manualScoreError && (
          <p className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
            {manualScoreError}
          </p>
        )}

        <form
          onSubmit={handleManualResultSubmit}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <select
            aria-label={lang === "hi" ? "परीक्षा चुनें" : "Select Exam"}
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
            type="number"
            step="0.01"
            min="0.01"
            max="100"
            required
            aria-label={lang === "hi" ? "आधिकारिक पर्सेंटाइल" : "Official Percentile"}
            placeholder={
              lang === "hi" ? "पर्सेंटाइल (जैसे: 92.45)" : "Percentile (e.g., 92.45)"
            }
            value={manualPercentile}
            onChange={(e) => setManualPercentile(e.target.value)}
            className="min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />

          <input
            type="number"
            min="1"
            required
            aria-label={lang === "hi" ? "आधिकारिक CRL रैंक" : "Official CRL Rank"}
            placeholder={
              lang === "hi" ? "CRL रैंक (जैसे: 68400)" : "CRL Rank (e.g., 68400)"
            }
            value={manualRank}
            onChange={(e) => setManualRank(e.target.value)}
            className="min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />

          <input
            type="number"
            step="0.1"
            min="0"
            max="100"
            aria-label={
              lang === "hi"
                ? "वैकल्पिक: 12वीं PCM %"
                : "Optional: Class 12th PCM %"
            }
            placeholder={
              lang === "hi"
                ? "12वीं PCM % (वैकल्पिक)"
                : "Class 12 PCM % (Optional)"
            }
            value={manualPcm}
            onChange={(e) => setManualPcm(e.target.value)}
            className="min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />

          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={fetching}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E6B52] px-5 py-2.5 text-base font-bold text-white transition hover:bg-[#185641] disabled:opacity-60"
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
          </div>
        </form>
      </section>

      <TelegramAlertsCard
        lang={lang}
        sarthiApplicationId={result.sarthiApplicationId}
        studentName={student.full_name}
        telegramChatId={student.telegram_chat_id}
        firebaseUid={firebaseUid}
        onSaveChatId={onUpdateTelegramChatId}
      />

      {summaryExam && (
        <PortalAutoFillModal
          lang={lang}
          portalTitle={lang === "hi" ? summaryExam.name_hi : summaryExam.name_en}
          officialUrl={summaryExam.official_url}
          student={student}
          documents={documents}
          onClose={() => setSummaryExam(null)}
        />
      )}

      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {rootCopy.counsellingDesk.logsModalTitle}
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
