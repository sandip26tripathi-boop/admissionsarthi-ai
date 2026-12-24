"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Edit3,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  PlusCircle,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AutoAdmissionResult,
  BudgetCap,
  CollegeCommunicationRecord,
  CollegeMatch,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { t } from "@/lib/i18n";
import { matchScholarshipsForProfile } from "@/lib/match-engine";
import {
  BUDGET_CAP_OPTIONS,
  SCHOLARSHIP_CATALOG,
  budgetCapToInr,
} from "@/lib/mock-data";
import {
  downloadChoiceFillingCsv,
  downloadChoiceFillingPdf,
  downloadProvisionalAdmissionLetterPdf,
} from "@/lib/pdf-generator";
import { CampusImage } from "@/components/CampusImage";
import { buildCollegeWhatsAppShareUrl } from "@/lib/whatsapp-share";
import { PortalAutoFillModal } from "@/components/PortalAutoFillModal";
import { TelegramAlertsCard } from "@/components/TelegramAlertsCard";
import {
  BranchRealityModal,
  CompareCollegesModal,
  LoanEmiModal,
} from "@/components/DecisionToolsModals";
import {
  SakhiShieldBanner,
  TargetScoreGoalCard,
} from "@/components/TargetAndSakhiBanners";

interface CounsellingDeskProps {
  lang: Language;
  onSelectLang?: (lang: Language) => void;
  student: StudentProfile;
  documents: DocumentItem[];
  result: AutoAdmissionResult;
  firebaseUid?: string | null;
  onUpdateContactOrDocs: (
    updatedPhone: string,
    updatedParentPhone: string,
    newDoc?: DocumentItem
  ) => void;
  onUpdateTelegramChatId?: (chatId: string) => void;
  onBackToHome: () => void;
  onWipeData?: () => Promise<void>;
}

export function CounsellingDesk({
  lang,
  onSelectLang,
  student,
  documents,
  result,
  firebaseUid,
  onUpdateContactOrDocs,
  onUpdateTelegramChatId,
  onBackToHome,
  onWipeData,
}: CounsellingDeskProps) {
  const rootCopy = t(lang);
  const copy = rootCopy.counsellingDesk;
  const examCopy = rootCopy.examDesk;
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [agreedIds, setAgreedIds] = useState<string[]>([]);
  const [customColleges, setCustomColleges] = useState<CollegeMatch[]>([]);
  const [zeroTuitionOnly, setZeroTuitionOnly] = useState(false);
  const [budgetFilter, setBudgetFilter] = useState<BudgetCap | "all">(
    student.budget_cap || "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<
    { id: string; name: string; short_name: string; city: string; state: string }[]
  >([]);
  const [addingCustom, setAddingCustom] = useState(false);
  const [lockCheck1, setLockCheck1] = useState(false);
  const [lockCheck2, setLockCheck2] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const [showLockConfirmModal, setShowLockConfirmModal] = useState(false);
  const [seatLocked, setSeatLocked] = useState(false);
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);
  const [filingSteps, setFilingSteps] = useState<string[]>([]);
  const [portalCollege, setPortalCollege] = useState<CollegeMatch | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"colleges" | "scholarships">(
    "colleges"
  );
  const [fitFilter, setFitFilter] = useState<
    "All" | "Safe" | "Moderate" | "Dream"
  >("All");
  const [loanModalCollege, setLoanModalCollege] = useState<CollegeMatch | null>(null);
  const [branchModalCode, setBranchModalCode] = useState<string | null>(null);
  const [comms, setComms] = useState<CollegeCommunicationRecord[]>([]);
  const [offerModalCollege, setOfferModalCollege] = useState<CollegeMatch | null>(null);
  const [simulatingReply, setSimulatingReply] = useState(false);

  const matchedScholarships = useMemo(() => {
    if (result.matchedScholarships && result.matchedScholarships.length > 0) {
      return result.matchedScholarships;
    }
    return matchScholarshipsForProfile(student, SCHOLARSHIP_CATALOG);
  }, [result.matchedScholarships, student]);

  const toggleCompareSelection = (collegeId: string) => {
    setCompareSelectedIds((prev) => {
      if (prev.includes(collegeId)) {
        return prev.filter((id) => id !== collegeId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), collegeId];
      }
      return [...prev, collegeId];
    });
  };

  const refreshComms = () => {
    fetch(
      `/api/outreach/webhook?appId=${encodeURIComponent(
        result.sarthiApplicationId
      )}`
    )
      .then((r) => r.json())
      .then((d: { communications?: CollegeCommunicationRecord[] }) => {
        if (Array.isArray(d.communications)) {
          setComms(d.communications);
        }
      })
      .catch(() => null);
  };

  useEffect(() => {
    refreshComms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.sarthiApplicationId]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/colleges/lookup?q=${encodeURIComponent(trimmed)}`)
        .then((r) => r.json())
        .then(
          (d: {
            suggestions?: {
              id: string;
              name: string;
              short_name: string;
              city: string;
              state: string;
            }[];
          }) => {
            setSuggestions(d.suggestions ?? []);
          }
        )
        .catch(() => null);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleAddAnyCollege = async (payload: {
    collegeId?: string;
    customQuery?: string;
  }) => {
    setAddingCustom(true);
    try {
      const res = await fetch("/api/colleges/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, student }),
      });
      if (res.ok) {
        const data = (await res.json()) as { college: CollegeMatch };
        setCustomColleges((prev) => {
          const withoutDup = prev.filter((c) => c.id !== data.college.id);
          return [data.college, ...withoutDup];
        });
        setSelectedId(data.college.id);
        setSearchQuery("");
        setSuggestions([]);
        await fetch("/api/outreach/send", {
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
            academicSummary: `JEE CRL ${student.jee_main_crl_rank ?? "Merit"} | ${
              student.pcm_percent ?? student.class_12_expected_percent ?? 0
            }% PCM`,
            preferredBranches: student.preferred_branches,
            budgetCapLabel: student.budget_cap || "Standard",
            collegeId: data.college.id,
            collegeName: data.college.short_name,
            recipientEmail: data.college.admission_email,
          }),
        }).catch(() => null);
        refreshComms();
      }
    } finally {
      setAddingCustom(false);
    }
  };

  const visibleShortlist = useMemo(() => {
    const combined = [...customColleges, ...result.top5];
    const base = combined.filter((c) => !skippedIds.includes(c.id));
    const capLimit =
      budgetFilter !== "all" ? budgetCapToInr(budgetFilter) : null;

    const filtered = base.filter((c) => {
      if (
        zeroTuitionOnly &&
        c.effective_annual_fee_inr > 35000 &&
        c.scholarship_deduction_annual_inr <
          Math.round(c.gross_annual_tuition_fee_inr * 0.5)
      ) {
        return false;
      }
      if (capLimit && c.effective_annual_fee_inr > capLimit) {
        return false;
      }
      if (fitFilter !== "All" && (c.fit_category ?? "Moderate") !== fitFilter) {
        return false;
      }
      return true;
    });

    return (filtered.length > 0 || fitFilter !== "All" ? filtered : base).slice(0, 8);
  }, [
    customColleges,
    result.top5,
    skippedIds,
    zeroTuitionOnly,
    budgetFilter,
    fitFilter,
  ]);

  const [selectedId, setSelectedId] = useState<string>(result.top5[0]?.id ?? "");
  const [ffsChoice, setFfsChoice] = useState<"freeze" | "float" | "slide">("freeze");
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPhone, setEditPhone] = useState(student.phone);
  const [editParentPhone, setEditParentPhone] = useState(student.parent_phone);
  const [editTelegramChatId, setEditTelegramChatId] = useState(
    student.telegram_chat_id ?? ""
  );

  const activeCollege =
    visibleShortlist.find((c) => c.id === selectedId) ??
    visibleShortlist[0] ??
    customColleges[0] ??
    result.top5[0];

  const handleAgreeCollegePortal = async (col: CollegeMatch) => {
    const portalUrl = col.official_url || "https://josaa.nic.in/";
    setAgreedIds((prev) => (prev.includes(col.id) ? prev : [...prev, col.id]));
    setPortalCollege(col);
    window.open(portalUrl, "_blank", "noopener,noreferrer");

    const calls: Promise<unknown>[] = [
      fetch("/api/exams/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          studentName: student.full_name,
          studentEmail: student.email,
          examCode: col.id,
          examName: col.short_name,
          decision: "agreed",
        }),
      }),
    ];

    if (
      col.college_type.includes("Private") ||
      col.college_type.includes("Deemed")
    ) {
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
            academicSummary: `JEE CRL ${student.jee_main_crl_rank ?? "Merit"} | ${
              student.pcm_percent ?? student.class_12_expected_percent ?? 0
            }% PCM`,
            preferredBranches: student.preferred_branches,
            budgetCapLabel: student.budget_cap || "Standard",
            collegeId: col.id,
            collegeName: col.short_name,
            recipientEmail: col.admission_email,
          }),
        })
      );
    }

    calls.push(
      fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestone: "agree_proceed_clicked",
          sarthiApplicationId: result.sarthiApplicationId,
          student,
          targetCode: col.id,
          targetName: col.short_name,
          officialUrl: col.official_url,
          recipientEmail: col.admission_email,
        }),
      })
    );

    await Promise.allSettled(calls);
    refreshComms();
  };

  const getCollegeOutreachStage = (collegeId: string) => {
    const colComms = comms.filter((c) => c.college_id === collegeId);
    if (colComms.some((c) => c.stage === "offer_ready")) return "offer_ready";
    if (colComms.some((c) => c.stage === "college_replied")) return "college_replied";
    if (colComms.some((c) => c.stage === "inquiry_sent") || agreedIds.includes(collegeId)) {
      return "inquiry_sent";
    }
    return null;
  };

  const handleSyncOrSimulateReply = async (col: CollegeMatch) => {
    setSimulatingReply(true);
    try {
      await fetch("/api/outreach/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          studentEmail: student.email,
          studentName: student.full_name,
          collegeId: col.id,
          collegeName: col.short_name,
          fromEmail: col.admission_email,
          board: student.board,
          category: student.category,
          state: student.state,
          branches: student.preferred_branches,
          netAnnualFeeHint: col.effective_annual_fee_inr,
          textBody: `${col.short_name} Admissions Desk reviewed [${result.sarthiApplicationId}] and offers a Provisional Merit Scholarship / Fee Waiver bringing Net Payable Fee to ₹${col.effective_annual_fee_inr.toLocaleString("en-IN")}/yr.`,
        }),
      });
      refreshComms();
    } finally {
      setSimulatingReply(false);
    }
  };

  const handleDownloadChoiceSheet = async () => {
    downloadChoiceFillingCsv(
      student,
      visibleShortlist,
      result.sarthiApplicationId
    );
    downloadChoiceFillingPdf(
      student,
      visibleShortlist,
      result.sarthiApplicationId
    );
    await fetch("/api/counselling/choice-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sarthiApplicationId: result.sarthiApplicationId,
        student,
        choices: visibleShortlist,
      }),
    }).catch(() => null);
  };

  const handleSkipCollege = async (col: CollegeMatch) => {
    setSkippedIds((prev) => (prev.includes(col.id) ? prev : [...prev, col.id]));
    await fetch("/api/exams/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sarthiApplicationId: result.sarthiApplicationId,
        studentName: student.full_name,
        studentEmail: student.email,
        examCode: col.id,
        examName: col.short_name,
        decision: "skipped",
      }),
    }).catch(() => null);
  };

  if (!activeCollege) {
    return (
      <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-8 text-center dark:border-[#3A251B] dark:bg-[#221611]">
        <p className="text-lg font-bold">All matched colleges were skipped.</p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setSkippedIds([])}
            className="rounded-xl bg-[#2C1810] px-5 py-2.5 text-sm font-bold text-[#FFFDF9]"
          >
            Restore Ranked Shortlist
          </button>
          <button
            type="button"
            onClick={onBackToHome}
            className="rounded-xl border border-[#E5D9C5] px-5 py-2.5 text-sm font-bold"
          >
            {rootCopy.backToHomeBtn}
          </button>
        </div>
      </div>
    );
  }

  const hasDiscrepancy = documents.some(
    (d) => d.verification_status === "expired" || d.verification_status === "mismatch"
  );

  const collegeName =
    lang === "hi" ? activeCollege.name_hi : activeCollege.name_en;

  const executeSeatLockAndDownload = async () => {
    setLockError(null);
    setShowLockConfirmModal(false);
    setSeatLocked(true);
    downloadProvisionalAdmissionLetterPdf(
      student,
      activeCollege,
      result.sarthiApplicationId
    );
    await Promise.allSettled([
      fetch("/api/notifications/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: result.sarthiApplicationId,
          milestone: "Seat Locked",
          studentName: student.full_name,
          studentEmail: student.email,
          studentPhone: student.phone,
          parentEmail: student.parent_email,
          parentPhone: student.parent_phone,
          details: `Seat ${ffsChoice.toUpperCase()} confirmed at ${activeCollege.short_name} (${activeCollege.branch_code}). Reporting Date: ${activeCollege.reporting_date}`,
        }),
      }),
      fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestone: "seat_locked",
          sarthiApplicationId: result.sarthiApplicationId,
          student,
          college: activeCollege,
          ffsChoice,
          hasDropYearGap,
        }),
      }),
    ]).catch(() => null);
  };

  const handleSeatFreezeOrDownload = async () => {
    if (!lockCheck1 || !lockCheck2) {
      setShowLockConfirmModal(true);
      setLockError(
        lang === "hi"
          ? "कृपया सीट लॉक से पहले 2-पॉइंट सत्यापन पूर्ण करें।"
          : "Verify both 2-Point Budget & Campus Safety checks before locking."
      );
      return;
    }
    await executeSeatLockAndDownload();
  };

  const handleShareWhatsapp = () => {
    const parentDigits = (student.parent_phone || "").replace(/\D/g, "");
    const targetPrefix =
      parentDigits.length >= 10
        ? `https://wa.me/${parentDigits.length === 10 ? `91${parentDigits}` : parentDigits}?text=`
        : "https://wa.me/?text=";

    const msg =
      lang === "hi"
        ? `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} — ${activeCollege.short_name} (${activeCollege.branch_code}) | निर्णय: ${ffsChoice.toUpperCase()} | वास्तविक नेट फीस: ₹${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/वर्ष | कोटा: ${activeCollege.quota_applied} | सुरक्षा: ${activeCollege.campus_safety_index || "Verified"}`
        : `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} — ${activeCollege.short_name} (${activeCollege.branch_code}) | Choice: ${ffsChoice.toUpperCase()} | Net Annual Fee: Rs.${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/yr | Quota: ${activeCollege.quota_applied} | Campus Safety: ${activeCollege.campus_safety_index || "Verified"}`;

    window.open(
      `${targetPrefix}${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const birthYear = student.dob ? Number(student.dob.slice(0, 4)) : 0;
  const hasDropYearGap =
    student.class_12_status === "passed" &&
    (student.class_12_passing_year === "2025" ||
      student.class_12_passing_year === "2024_or_earlier" ||
      (birthYear > 0 && 2027 - birthYear >= 19));

  const handleReuploadDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUpdateContactOrDocs(editPhone, editParentPhone, {
      id: `reupload-${Date.now()}`,
      doc_type: "income_cert",
      source: "manual_upload",
      file_name: file.name,
      extracted_name: student.full_name,
      name_matched: true,
      expiry_date: "2027-03-31",
      is_expired: false,
      verification_status: "verified",
      extracted_summary_en: `Re-uploaded ${file.name}`,
      extracted_summary_hi: `${file.name} पुनः अपलोड किया गया`,
    });
    setShowEditModal(false);
  };

  return (
    <div className="space-y-7">
      <TargetScoreGoalCard lang={lang} student={student} />
      <SakhiShieldBanner lang={lang} student={student} />

      {/* Main Active Counselling Card */}
      <section className="overflow-hidden rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] shadow-xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-9 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-1.5 text-sm font-bold text-[#2C1810] transition hover:bg-[#E5D9C5] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <ArrowLeft className="h-4 w-4 text-[#B47B2B]" />
                  <span>{rootCopy.backToHomeBtn.replace("← ", "")}</span>
                </button>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#1E6B52] px-4 py-1.5 text-sm font-bold text-white">
                  <BadgeCheck className="h-4 w-4" />
                  {copy.verifiedBadge}
                </span>
                <span className="rounded-full border border-[#B47B2B]/50 bg-[#F6F1E7] px-3.5 py-1.5 font-mono text-sm font-bold text-[#2C1810] dark:bg-[#140D0A] dark:text-[#D4A359]">
                  {copy.appIdLabel}: {result.sarthiApplicationId}
                </span>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                {onSelectLang && (
                  <button
                    type="button"
                    onClick={() => onSelectLang(lang === "en" ? "hi" : "en")}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B47B2B]/50 bg-[#F6F1E7] px-3 py-1.5 text-xs font-bold text-[#2C1810] hover:bg-[#E5D9C5] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]"
                  >
                    <span>Parent Mode: {lang === "hi" ? "हिंदी -> EN" : "EN -> हिंदी"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E6B52]/50 bg-[#1E6B52]/10 px-3 py-1.5 text-xs font-bold text-[#1E6B52] hover:bg-[#1E6B52]/20 dark:text-emerald-300"
                >
                  <FileDown className="h-4 w-4" />
                  <span>{lang === "hi" ? "रिपोर्ट PDF डाउनलोड" : "Download Report (PDF)"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowLogsModal(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] px-3.5 py-1.5 text-sm font-semibold text-[#2C1810] hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]"
                >
                  <ClipboardList className="h-4 w-4 text-[#B47B2B]" />
                  <span>{copy.viewLogsBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-1.5 text-sm font-semibold text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <Edit3 className="h-4 w-4 text-[#B47B2B]" />
                  <span>{copy.updateContactBtn}</span>
                </button>

                {onWipeData && (
                  <button
                    type="button"
                    onClick={() => setShowWipeConfirm((v) => !v)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{lang === "hi" ? "मेरा डेटा हटाएं" : "Delete My Data"}</span>
                  </button>
                )}
              </div>

              {showWipeConfirm && onWipeData && (
                <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100">
                  <span>
                    {lang === "hi"
                      ? "क्या आप अपना डेटा व खाता Supabase से स्थायी रूप से हटाना चाहते हैं?"
                      : "Permanently wipe your profile, uploaded files, and alert logs from Supabase?"}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowWipeConfirm(false)}
                      className="rounded-lg border border-rose-300 px-3 py-1"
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

            <h1 className="mt-5 text-[28px] font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[34px]">
              {copy.title}
            </h1>
            <p className="mt-2 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              {copy.subtitle}
            </p>

            {result.aiCounselingSummary && (
              <div className="mt-4 rounded-2xl border border-[#B47B2B]/40 bg-[#F6F1E7] p-4 text-sm leading-relaxed text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
                <span className="mb-1 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B47B2B]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === "hi"
                    ? "AI काउंसलिंग सारांश (अंग्रेजी + हिंदी)"
                    : "Bilingual AI Counseling & ROI Summary"}
                </span>
                <p className="whitespace-pre-line">{result.aiCounselingSummary}</p>
              </div>
            )}

            {/* One-Window 4-Stage Single-Action Progress Bar */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
              {copy.stages.map((stLabel, idx) => (
                <div
                  key={stLabel}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    idx < 3
                      ? "border-[#1E6B52]/40 bg-[#1E6B52]/10 text-[#1E6B52] dark:text-emerald-300"
                      : "border-[#B47B2B] bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                  }`}
                >
                  {idx < 3 ? "✓ " : "● "}
                  {stLabel}
                </div>
              ))}
            </div>

            {/* Urgent Document Discrepancy Fix Alert */}
            <div
              className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 text-[15px] font-semibold ${
                hasDiscrepancy
                  ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                  : "border-[#1E6B52]/30 bg-[#1E6B52]/10 text-[#1E6B52] dark:text-emerald-300"
              }`}
            >
              {hasDiscrepancy ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <div>
                <div>{copy.discrepancyTitle}</div>
                <div className="font-normal">
                  {hasDiscrepancy ? copy.discrepancyWarn : copy.discrepancyClear}
                </div>
              </div>
            </div>

            {/* Matched College Summary + 3-Yr Probability & Know This Branch */}
            <div className="mt-5 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-5 dark:border-[#3A251B] dark:bg-[#140D0A]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold uppercase tracking-wider text-[#B47B2B]">
                  {copy.collegeLabel} • {activeCollege.nba_naac_accreditation}
                </p>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                    activeCollege.admission_probability_band === "High"
                      ? "bg-[#1E6B52] text-white"
                      : activeCollege.admission_probability_band === "Moderate"
                      ? "bg-[#B47B2B] text-[#140D0A]"
                      : "bg-amber-200 text-amber-950"
                  }`}
                >
                  3-Yr Cutoff Chance: {activeCollege.admission_probability_band} (
                  {activeCollege.match_probability_pct}%)
                </span>
              </div>

              <h2 className="mt-1 text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {collegeName}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <p className="text-base font-semibold text-[#1E6B52] dark:text-emerald-300">
                  {copy.branchLabel}: {activeCollege.branch_name} ({activeCollege.branch_code})
                </p>
                <button
                  type="button"
                  onClick={() => setBranchModalCode(activeCollege.branch_code)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#B47B2B]/50 bg-[#FFFDF9] px-2.5 py-1 text-xs font-bold text-[#2C1810] hover:bg-[#E5D9C5]/40 dark:bg-[#221611] dark:text-[#D4A359]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#B47B2B]" />
                  <span>{copy.knowBranchBtn}</span>
                </button>
              </div>

              <p className="mt-2 text-base text-[#2C1810] dark:text-[#F6F1E7]">
                {copy.quotaLabel}: <strong>{activeCollege.quota_applied}</strong>
              </p>
              <p className="mt-1 text-sm text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                {copy.reportingDateLabel}:{" "}
                <strong>{activeCollege.reporting_date}</strong> •{" "}
                {activeCollege.address}
              </p>

              {/* Direct Official College Admissions Desk */}
              <div className="mt-3 rounded-xl border border-[#B47B2B]/40 bg-[#FFFDF9] p-3 text-xs dark:border-[#3A251B] dark:bg-[#221611]">
                <span className="font-bold uppercase tracking-wider text-[#B47B2B]">
                  {lang === "hi"
                    ? "आधिकारिक कॉलेज एडमिशन डेस्क (100% सेल्फ-सर्विस सीधा संपर्क)"
                    : "Verified Official College Admissions Desk"}
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-[#2C1810] dark:text-[#F6F1E7]">
                  <a
                    href={`tel:${activeCollege.nodal_officer_phone}`}
                    className="hover:text-[#B47B2B] hover:underline"
                  >
                    Helpline: {activeCollege.nodal_officer_phone}
                  </a>
                  <a
                    href={`mailto:${activeCollege.admission_email}`}
                    className="hover:text-[#B47B2B] hover:underline"
                  >
                    Email: {activeCollege.admission_email}
                  </a>
                  {activeCollege.official_url && (
                    <a
                      href={activeCollege.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#1E6B52] underline dark:text-emerald-300"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <a
                    href={buildCollegeWhatsAppShareUrl(activeCollege, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-2.5 py-1 text-[11px] font-bold text-[#1E6B52] transition hover:bg-[#1E6B52]/20 dark:text-emerald-300"
                  >
                    <Share2 className="h-3 w-3 shrink-0" />
                    <span>
                      {lang === "hi"
                        ? "WhatsApp पर शेयर करें"
                        : "Share on WhatsApp"}
                    </span>
                  </a>
                </div>
              </div>

              {/* Financial Flexibility + Sakhi Campus Safety Index Badges */}
              <div className="mt-3 flex flex-wrap gap-2">
                {activeCollege.fits_budget_cap && (
                  <span className="rounded-lg bg-[#1E6B52] px-2.5 py-1 text-xs font-bold text-white">
                    ✓ Fits Parent Budget Cap
                  </span>
                )}
                {activeCollege.campus_safety_index && (
                  <span className="rounded-lg border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-2.5 py-1 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
                    🛡 {activeCollege.campus_safety_index}
                  </span>
                )}
                {activeCollege.installment_support && (
                  <span className="rounded-lg border border-[#1E6B52]/30 bg-[#1E6B52]/10 px-2.5 py-1 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
                    ✓ Semester-Wise Installment Support
                  </span>
                )}
                {activeCollege.low_upfront_scholarship_support && (
                  <span className="rounded-lg border border-[#1E6B52]/30 bg-[#1E6B52]/10 px-2.5 py-1 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
                    ✓ Zero/Low Upfront Scholarship Fee
                  </span>
                )}
                {activeCollege.pm_vidyalaxmi_eligible && (
                  <button
                    type="button"
                    onClick={() => setLoanModalCollege(activeCollege)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B47B2B]/60 bg-[#FFFDF9] px-2.5 py-1 text-xs font-bold text-[#2C1810] hover:bg-[#E5D9C5]/40 dark:bg-[#221611] dark:text-[#D4A359]"
                  >
                    <Calculator className="h-3.5 w-3.5 text-[#B47B2B]" />
                    <span>PM-Vidyalaxmi Collateral-Free Loan • {copy.loanEmiBtn}</span>
                  </button>
                )}
              </div>

              {/* Automatic Plan-B Backup Suggestion when cutoff chance is Competitive */}
              {activeCollege.admission_probability_band === "Competitive" && (
                <div className="mt-3 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  <Sparkles className="mr-1.5 inline h-4 w-4 text-amber-600" />
                  Plan-B Backup Shield:{" "}
                  {lang === "hi" ? result.planB.pathway_hi : result.planB.pathway_en} (
                  {result.planB.backup_college})
                </div>
              )}

              {/* Automatic Gap Certificate Reminder */}
              {hasDropYearGap && (
                <div className="mt-3 rounded-xl border border-[#B47B2B]/50 bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#2C1810] dark:bg-[#221611] dark:text-[#F6F1E7]">
                  ✓ Drop-Year Gap Certificate Format automatically appended inside your Physical Reporting Checklist PDF.
                </div>
              )}
            </div>

            {/* Parent-Friendly 1-Page Decision Summary Card (Net Out-of-Pocket Fee Breakdown + 4 Metrics) */}
            <div className="mt-5 rounded-2xl border-2 border-[#B47B2B]/50 bg-[#F6F1E7] p-5 dark:border-[#B47B2B]/40 dark:bg-[#140D0A]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#B47B2B]">
                  {copy.parentCardTitle}
                </p>
                {visibleShortlist.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setShowCompareModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C1810] px-3 py-1.5 text-xs font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    <span>{copy.compareBtn}</span>
                  </button>
                )}
              </div>

              {/* Net Out-of-Pocket Annual Fee Breakdown Bar */}
              <div className="mt-3 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611]">
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <span className="block text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Gross Annual Tuition Fee
                    </span>
                    <span className="font-bold line-through opacity-75">
                      ₹{activeCollege.gross_annual_tuition_fee_inr.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Estimated Scholarship Deduction
                    </span>
                    <span className="font-bold text-[#1E6B52] dark:text-emerald-300">
                      - ₹{activeCollege.scholarship_deduction_annual_inr.toLocaleString("en-IN")}/yr
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                      Net Payable Annual Fee (Actual Cost)
                    </span>
                    <span className="text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                      ₹{activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/yr
                    </span>
                  </div>
                </div>
                <p className="mt-2 border-t border-[#E5D9C5] pt-2 text-xs font-semibold text-[#2C1810]/75 dark:border-[#3A251B] dark:text-[#F6F1E7]/75">
                  1st-Day Reporting Deposit: ₹{activeCollege.first_day_deposit_inr.toLocaleString("en-IN")}{" "}
                  {activeCollege.post_scholarship_refund_inr > 0
                    ? `• Est. Post-Scholarship Refund: ₹${activeCollege.post_scholarship_refund_inr.toLocaleString("en-IN")}`
                    : "• Adjusted directly against net tuition"}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611]">
                  <span className="text-xs font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                    1. {copy.parentFeeLabel}
                  </span>
                  <p className="mt-1 text-xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                    ₹{activeCollege.total_4yr_net_fee_inr.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#1E6B52] dark:text-emerald-300">
                    {activeCollege.scholarship_scheme_names.join(" + ") || activeCollege.quota_applied}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611]">
                  <span className="text-xs font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                    2. {copy.parentPkgLabel}
                  </span>
                  <p className="mt-1 text-xl font-extrabold text-[#1E6B52] dark:text-emerald-300">
                    ₹{activeCollege.nirf_median_package_lpa} LPA Median
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                    Highest: ₹{activeCollege.highest_package_lpa} LPA •{" "}
                    {activeCollege.three_year_placement_pct}% Placed
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611]">
                  <span className="text-xs font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                    3. {copy.parentHostelLabel}
                  </span>
                  <p className="mt-1 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    On-Campus Boys &amp; Girls Hostels Available
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                    Approx. ₹{activeCollege.hostel_fee_annual_inr.toLocaleString("en-IN")}/year (Mess Included Option)
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611]">
                  <span className="text-xs font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                    4. {copy.parentTravelLabel}
                  </span>
                  <p className="mt-1 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    {activeCollege.city}, {activeCollege.state}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                    {activeCollege.state.toLowerCase() ===
                    (student.state || "").toLowerCase()
                      ? `Within Your Home State (${student.state}) — Easy 2–6 hr Rail/Road Access`
                      : `National Education Hub from ${student.state || "Home State"} — Direct Rail/Air Link`}
                  </p>
                </div>
              </div>
            </div>

            {/* 1-Click Freeze / Float / Slide Decision Helper */}
            <div className="mt-6 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/70 p-5 dark:border-[#3A251B] dark:bg-[#140D0A]/70">
              <p className="mb-3 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {copy.ffsTitle}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {copy.ffsOptions.map((opt) => {
                  const active = ffsChoice === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setFfsChoice(opt.key as "freeze" | "float" | "slide")
                      }
                      className={`rounded-xl p-3.5 text-left transition ${
                        active
                          ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                          : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span>{opt.label}</span>
                        {active && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      </div>
                      <p className="mt-1 text-xs opacity-85">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-Point Mistake-Proof Choice Lock Guard */}
            <div className="mt-5 space-y-2 rounded-2xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B47B2B]">
                2-Point Mistake-Proof Choice Lock Guard
              </p>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={lockCheck1}
                  onChange={(e) => {
                    setLockCheck1(e.target.checked);
                    setLockError(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#1E6B52]"
                />
                <span>
                  I verified {activeCollege.short_name}&apos;s AICTE/NBA accreditation,{" "}
                  {activeCollege.branch_code} branch, and Net Annual Fee (₹
                  {activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}).
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={lockCheck2}
                  onChange={(e) => {
                    setLockCheck2(e.target.checked);
                    setLockError(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#1E6B52]"
                />
                <span>
                  Both Student &amp; Parent agree on{" "}
                  <strong>{ffsChoice.toUpperCase()}</strong> before locking and
                  generating the Provisional Letter PDF.
                </span>
              </label>
              {lockError && (
                <p className="text-xs font-bold text-rose-600">{lockError}</p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSeatFreezeOrDownload}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#2C1810] px-5 py-3 text-base font-bold text-[#FFFDF9] shadow-md transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <FileDown className="h-5 w-5 text-[#D4A359] dark:text-[#140D0A]" />
                <span>{copy.downloadBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadChoiceSheet}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#B47B2B] bg-[#FFFDF9] px-5 py-3 text-base font-bold text-[#2C1810] transition hover:bg-[#F6F1E7] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              >
                <FileSpreadsheet className="h-5 w-5 text-[#B47B2B]" />
                <span>{copy.choiceCsvBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => handleAgreeCollegePortal(activeCollege)}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#2C1810]/30 bg-[#F6F1E7] px-5 py-3 text-base font-bold text-[#2C1810] transition hover:bg-[#E5D9C5] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]"
              >
                <span>{examCopy.agreeBtn}</span>
                <ExternalLink className="h-4 w-4 text-[#B47B2B]" />
              </button>

              <button
                type="button"
                onClick={handleShareWhatsapp}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#1E6B52] px-5 py-3 text-base font-bold text-white shadow-md transition hover:bg-[#185641]"
              >
                <Share2 className="h-5 w-5" />
                <span>{copy.whatsappBtn}</span>
              </button>
            </div>
          </div>

          <div className="p-4 lg:col-span-4">
            <CampusImage
              src={activeCollege.campus_image_url}
              alt={activeCollege.short_name}
              className="h-64 rounded-2xl lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Post-Admission Scholarship Filing Tracker */}
      <section
        className={`rounded-3xl border p-6 transition ${
          seatLocked
            ? "border-2 border-[#1E6B52] bg-[#1E6B52]/5 shadow-md dark:bg-[#1E6B52]/10"
            : "border-[#E5D9C5] bg-[#FFFDF9] dark:border-[#3A251B] dark:bg-[#221611]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
            <ClipboardCheck className="h-5 w-5 text-[#1E6B52]" />
            <span>
              {lang === "hi"
                ? "प्रवेश के बाद छात्रवृत्ति आवेदन ट्रैकर (NSP / MMVY / Pragati / Post-Matric)"
                : "Post-Admission Scholarship Filing Tracker (NSP / MMVY / Pragati / Post-Matric)"}
            </span>
          </div>
          {seatLocked && (
            <span className="rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
              ✓ Seat Locked — Portal Filing Windows Active
            </span>
          )}
        </div>
        <p className="mt-1.5 text-sm text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
          {lang === "hi"
            ? "रिपोर्टिंग के बाद छात्रवृत्ति न छूटे इसके लिए कॉलेज बोनफाइड और पोर्टल समय-सीमा (अगस्त–नवंबर) चेक करें:"
            : "Never miss approved scholarships after reporting — track bonafide certificate uploads & August–November portal filing windows:"}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          {[
            "1. College Bonafide & Fee Receipt Collected",
            "2. NSP / MP MMVY / Pragati Portal Application Filed",
            "3. Institute Nodal Officer Verification Completed",
            "4. DBT Scholarship Reimbursement Credited",
          ].map((stepLabel) => {
            const checked = filingSteps.includes(stepLabel);
            return (
              <label
                key={stepLabel}
                className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold transition ${
                  checked
                    ? "border-[#1E6B52] bg-[#1E6B52]/10 text-[#1E6B52] dark:text-emerald-300"
                    : "border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setFilingSteps((prev) =>
                      prev.includes(stepLabel)
                        ? prev.filter((s) => s !== stepLabel)
                        : [...prev, stepLabel]
                    )
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#1E6B52]"
                />
                <span>{stepLabel}</span>
              </label>
            );
          })}
        </div>
      </section>

      <TelegramAlertsCard
        lang={lang}
        sarthiApplicationId={result.sarthiApplicationId}
        studentName={student.full_name}
        telegramChatId={student.telegram_chat_id}
        firebaseUid={firebaseUid}
        onSaveChatId={onUpdateTelegramChatId}
      />

      {/* Smart Add-Any-College Search Bar */}
      <section className="rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="flex items-center gap-2 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
          <Search className="h-5 w-5 text-[#B47B2B]" />
          <span>
            {lang === "hi"
              ? "कोई पसंदीदा कॉलेज छूट गया? खोजें और अपनी शॉर्टलिस्ट में जोड़ें"
              : "Missed a Preferred College? Search & Add to Your Shortlist"}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
          Try: Mahindra University Hyderabad, UPES Dehradun, Thapar Patiala, VIT, SRM, Manipal, LNCT, or type any local institute.
        </p>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search college name or city..."
            className="min-h-[48px] flex-1 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 text-base text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
          />
          {searchQuery.trim() && (
            <button
              type="button"
              disabled={addingCustom}
              onClick={() => handleAddAnyCollege({ customQuery: searchQuery.trim() })}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>
                {addingCustom
                  ? "Evaluating..."
                  : `+ AI Lookup & Add "${searchQuery.trim()}"`}
              </span>
            </button>
          )}
        </div>
        {suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleAddAnyCollege({ collegeId: s.id })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 py-1.5 text-xs font-bold text-[#2C1810] hover:border-[#B47B2B] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              >
                <PlusCircle className="h-3.5 w-3.5 text-[#1E6B52]" />
                <span>
                  {s.short_name} ({s.city}, {s.state})
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Priority-Ranked Top 5-7 Shortlist & Matched Scholarships Tabs */}
      <section className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D9C5] pb-4 dark:border-[#3A251B]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("colleges")}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-sm font-bold transition ${
                activeTab === "colleges"
                  ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                  : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              }`}
            >
              {lang === "hi"
                ? `सुझाए गए कॉलेज (${visibleShortlist.length})`
                : `College Recommendations (${visibleShortlist.length})`}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("scholarships")}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-sm font-bold transition ${
                activeTab === "scholarships"
                  ? "bg-[#1E6B52] text-white"
                  : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              }`}
            >
              {lang === "hi"
                ? `पात्र छात्रवृत्तियाँ (${matchedScholarships.length})`
                : `Scholarship Matching (${matchedScholarships.length})`}
            </button>
          </div>

          {activeTab === "colleges" && (
            <div className="no-print flex flex-wrap items-center gap-2">
              {(["All", "Safe", "Moderate", "Dream"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setFitFilter(tier)}
                  className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                    fitFilter === tier
                      ? tier === "Safe"
                        ? "bg-[#1E6B52] text-white"
                        : tier === "Moderate"
                        ? "bg-amber-600 text-white"
                        : tier === "Dream"
                        ? "bg-indigo-600 text-white"
                        : "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                      : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                  }`}
                >
                  {tier}
                </button>
              ))}

              <select
                aria-label="Filter by Maximum Annual Budget Cap"
                value={budgetFilter}
                onChange={(e) =>
                  setBudgetFilter(e.target.value as BudgetCap | "all")
                }
                className="min-h-[38px] rounded-xl border border-[#B47B2B]/50 bg-[#F6F1E7] px-3 py-1.5 text-xs font-bold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]"
              >
                <option value="all">All Budget Caps</option>
                {BUDGET_CAP_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label_en}
                  </option>
                ))}
              </select>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B47B2B]/50 bg-[#F6F1E7] px-3.5 py-2 text-xs font-bold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#D4A359]">
                <input
                  type="checkbox"
                  checked={zeroTuitionOnly}
                  onChange={(e) => setZeroTuitionOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#1E6B52]"
                />
                <span>{copy.zeroTuitionFilter}</span>
              </label>
            </div>
          )}
        </div>

        {activeTab === "scholarships" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {matchedScholarships.map((sch) => (
                <div
                  key={sch.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#1E6B52]/35 bg-[#F6F1E7] p-5 dark:border-[#3A251B] dark:bg-[#140D0A]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#1E6B52] px-3 py-0.5 text-xs font-bold text-white">
                        {sch.eligible_gender === "Female"
                          ? "Girls Special Grant"
                          : "Eligible Match"}
                      </span>
                      <span className="text-xs font-bold text-[#8A5A19] dark:text-[#D4A359]">
                        Deadline: {sch.deadline_date}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                      {lang === "hi" ? sch.name_hi : sch.name_en}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                      Provider: {sch.provider}
                    </p>
                    <p className="mt-2 text-base font-extrabold text-[#1E6B52] dark:text-emerald-300">
                      Benefit: {lang === "hi" ? sch.benefit_amount_hi : sch.benefit_amount_en}
                    </p>
                    {(sch.notes_en || sch.notes_hi) && (
                      <p className="mt-1.5 text-xs text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                        {lang === "hi" ? sch.notes_hi ?? sch.notes_en : sch.notes_en}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 border-t border-[#E5D9C5] pt-3 dark:border-[#3A251B]">
                    <a
                      href={sch.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#2C1810] px-4 py-2 text-xs font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    >
                      <span>
                        {lang === "hi"
                          ? "आधिकारिक छात्रवृत्ति पोर्टल खोलें"
                          : "Open Official Scholarship Portal"}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {compareSelectedIds.length > 0 && (
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B47B2B]/60 bg-[#F6F1E7] px-4 py-3 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]">
                <span className="font-bold text-[#2C1810] dark:text-[#F6F1E7]">
                  {compareSelectedIds.length === 1
                    ? lang === "hi"
                      ? "तुलना करने के लिए 1 और कॉलेज चुनें (अधिकतम 3)"
                      : "Select 1 more college card to compare side-by-side (2–3 colleges)"
                    : lang === "hi"
                    ? `${compareSelectedIds.length} कॉलेज तुलना के लिए चुने गए हैं`
                    : `${compareSelectedIds.length} colleges selected for side-by-side comparison`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareSelectedIds([])}
                    className="rounded-lg border border-[#E5D9C5] px-3 py-1 text-xs font-semibold"
                  >
                    Clear
                  </button>
                  {compareSelectedIds.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => setShowCompareModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C1810] px-4 py-1.5 text-xs font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      <span>Compare ({compareSelectedIds.length})</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {visibleShortlist.length === 0 ? (
              <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-6 text-center text-sm font-semibold dark:border-[#3A251B] dark:bg-[#140D0A]">
                <p>No colleges matched the selected filter combination.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFitFilter("All");
                    setZeroTuitionOnly(false);
                    setBudgetFilter("all");
                  }}
                  className="mt-3 rounded-xl bg-[#2C1810] px-4 py-2 text-xs font-bold text-[#FFFDF9]"
                >
                  Show All Matched Colleges
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {visibleShortlist.map((col, idx) => {
                  const active = col.id === activeCollege.id;
                  const rankNum = idx + 1;
                  const isAgreed = agreedIds.includes(col.id);
                  const isCompared = compareSelectedIds.includes(col.id);
                  const fitCategory = col.fit_category ?? "Moderate";
                  const title = lang === "hi" ? col.name_hi : col.name_en;
                  const fitBadgeStyle =
                    fitCategory === "Safe"
                      ? "bg-[#1E6B52] text-white"
                      : fitCategory === "Moderate"
                      ? "bg-amber-600 text-white"
                      : "bg-indigo-600 text-white";

                  return (
                    <div
                      key={col.id}
                      onClick={() => setSelectedId(col.id)}
                      className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition ${
                        active
                          ? "border-[#B47B2B] bg-[#F6F1E7] ring-2 ring-[#B47B2B]/50 dark:bg-[#140D0A]"
                          : "border-[#E5D9C5] bg-[#FFFDF9] hover:border-[#B47B2B]/60 dark:border-[#3A251B] dark:bg-[#221611]"
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                                rankNum === 1
                                  ? "bg-[#B47B2B] text-[#140D0A]"
                                  : "bg-[#2C1810] text-[#FFFDF9]"
                              }`}
                            >
                              {rankNum === 1
                                ? examCopy.rankBestMatchBadge
                                : `${examCopy.rankBadgePrefix}${rankNum}`}
                            </span>

                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${fitBadgeStyle}`}
                            >
                              {fitCategory}
                            </span>

                            <span className="rounded-full border border-[#E5D9C5] bg-[#FFFDF9] px-2.5 py-0.5 text-[11px] font-bold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359]">
                              {col.nirf_rank ? `NIRF #${col.nirf_rank}` : "AICTE Verified"}
                            </span>
                          </div>

                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5D9C5] bg-[#FFFDF9] px-2.5 py-1 text-xs font-bold text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
                          >
                            <input
                              type="checkbox"
                              checked={isCompared}
                              onChange={() => toggleCompareSelection(col.id)}
                              className="h-3.5 w-3.5 accent-[#B47B2B]"
                            />
                            <span>Compare</span>
                          </label>
                        </div>

                        <h3 className="mt-2.5 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                          {title}
                        </h3>
                        <p className="mt-1 text-sm text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                          {col.branch_name} ({col.branch_code}) • {col.quota_applied}
                        </p>

                        <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-3 text-xs dark:border-[#3A251B] dark:bg-[#221611]">
                          <div>
                            <span className="block opacity-65">Annual Tuition + Hostel</span>
                            <span className="font-extrabold">
                              ₹{col.effective_annual_fee_inr.toLocaleString("en-IN")} + ₹{col.hostel_fee_annual_inr.toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="block opacity-65">Closing Rank &amp; Match</span>
                            <span className="font-extrabold text-[#1E6B52] dark:text-emerald-300">
                              {isAgreed
                                ? examCopy.agreedTag
                                : `CRL ~${col.closing_rank_applicable.toLocaleString("en-IN")} (${col.match_probability_pct}%)`}
                            </span>
                          </div>
                          <div>
                            <span className="block opacity-65">Median Package &amp; Placement</span>
                            <span className="font-extrabold">
                              ₹{col.nirf_median_package_lpa} LPA ({col.three_year_placement_pct}%)
                            </span>
                          </div>
                          <div>
                            <span className="block opacity-65">ROI Ratio (4-Yr Fee vs Pkg)</span>
                            <span className="font-extrabold text-[#8A5A19] dark:text-[#D4A359]">
                              {col.roi_ratio}x ROI
                            </span>
                          </div>
                        </div>

                        {/* Girls' Safety & Special Features Scorecard */}
                        <div className="mt-2.5 rounded-xl border border-[#1E6B52]/30 bg-[#1E6B52]/5 p-3 text-xs dark:bg-[#1E6B52]/10">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#1E6B52] dark:text-emerald-300">
                            <span>
                              🛡 Girls&apos; Safety Scorecard: {col.safety_score.toFixed(1)} / 5.0
                            </span>
                            <span>
                              Girls&apos; Hostel: {col.girls_hostel_available ? "Available" : "Verify"}
                            </span>
                          </div>
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
                            {(col.girls_special_features ?? []).slice(0, 3).map((feat) => (
                              <li key={feat}>• {feat}</li>
                            ))}
                          </ul>
                        </div>

                        {/* Official Website & Anti-Ragging Links */}
                        <div className="mt-2.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7]/80 px-3 py-2 text-[11px] dark:border-[#3A251B] dark:bg-[#140D0A]/80">
                          <span className="block font-bold text-[#8A5A19] dark:text-[#D4A359]">
                            Official Admissions Desk &amp; Verification Links
                          </span>
                          <span className="block text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
                            Tel: {col.nodal_officer_phone} • {col.admission_email}
                          </span>
                          <div className="mt-1 flex flex-wrap gap-3">
                            <a
                              href={col.official_website}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-bold text-[#1E6B52] underline dark:text-emerald-300"
                            >
                              <span>Official Website</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <a
                              href={col.anti_ragging_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-bold text-[#2C1810] underline dark:text-[#D4A359]"
                            >
                              <span>Anti-Ragging Helpline</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>

                        {/* 3-Stage Two-Way College Communication Status Pill */}
                        {(() => {
                          const outreachStage = getCollegeOutreachStage(col.id);
                          if (!outreachStage) return null;
                          const label =
                            outreachStage === "offer_ready"
                              ? "3. Offer Ready to Review"
                              : outreachStage === "college_replied"
                              ? "2. College Replied"
                              : "1. Inquiry Sent";
                          return (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  outreachStage === "offer_ready"
                                    ? "bg-[#1E6B52] text-white"
                                    : outreachStage === "college_replied"
                                    ? "bg-[#B47B2B] text-[#140D0A]"
                                    : "bg-[#2C1810]/10 text-[#2C1810] dark:bg-white/10 dark:text-[#D4A359]"
                                }`}
                              >
                                {label}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOfferModalCollege(col);
                                }}
                                className="text-[11px] font-bold text-[#B47B2B] underline hover:text-[#2C1810]"
                              >
                                View Official Offer Summary
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      <div
                        className="no-print mt-4 flex flex-wrap gap-2 border-t border-[#E5D9C5] pt-3 dark:border-[#3A251B]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleAgreeCollegePortal(col)}
                          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2C1810] px-3.5 py-1.5 text-xs font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                        >
                          <span>{examCopy.agreeBtn}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSkipCollege(col)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-1.5 text-xs font-semibold text-[#2C1810] hover:bg-rose-50 hover:text-rose-700 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                        >
                          <SkipForward className="h-3.5 w-3.5" />
                          <span>{examCopy.skipBtn}</span>
                        </button>

                        <a
                          href={buildCollegeWhatsAppShareUrl(col, lang)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E6B52]/50 bg-[#1E6B52]/10 px-3 py-1.5 text-xs font-bold text-[#1E6B52] transition hover:bg-[#1E6B52]/20 dark:border-emerald-700/60 dark:text-emerald-300"
                        >
                          <Share2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {lang === "hi"
                              ? "WhatsApp पर शेयर करें"
                              : "Share on WhatsApp"}
                          </span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        <p className="mt-4 border-t border-[#E5D9C5] pt-3 text-xs text-[#2C1810]/70 dark:border-[#3A251B] dark:text-[#F6F1E7]/70">
          {lang === "hi"
            ? "सूचना: ऊपर दिए गए शुल्क, प्लेसमेंट, कट-ऑफ रैंक और सुरक्षा स्कोर अनुमानित संदर्भ आंकड़े हैं। अंतिम निर्णय से पहले संबंधित कॉलेज व छात्रवृत्ति के आधिकारिक पोर्टल पर पुष्टि अवश्य करें।"
            : "Reference Note: Fee, placement, cutoff rank, and campus safety figures shown above are approximate reference estimates. Always verify final figures, rules, and deadlines directly on the linked official portals."}
        </p>
      </section>

      {portalCollege && (
        <PortalAutoFillModal
          lang={lang}
          portalTitle={`${portalCollege.short_name} — ${portalCollege.counselling_authority}`}
          officialUrl={portalCollege.official_url || "https://josaa.nic.in/"}
          student={student}
          documents={documents}
          onClose={() => setPortalCollege(null)}
        />
      )}

      {showCompareModal && [...customColleges, ...result.top5].length >= 2 && (
        <CompareCollegesModal
          lang={lang}
          student={student}
          colleges={[...customColleges, ...result.top5]}
          initialSelectedIds={
            compareSelectedIds.length >= 2 ? compareSelectedIds : undefined
          }
          onClose={() => setShowCompareModal(false)}
        />
      )}

      {showLockConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                <ShieldCheck className="h-5 w-5 text-[#1E6B52]" />
                <span>2-Point Mistake-Proof Choice Lock Guard</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowLockConfirmModal(false)}
                className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-3.5 font-medium dark:border-[#3A251B] dark:bg-[#140D0A]">
                <input
                  type="checkbox"
                  checked={lockCheck1}
                  onChange={(e) => setLockCheck1(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1E6B52]"
                />
                <span>
                  1. <strong>Budget Compliance Verified:</strong> Confirmed Net Annual Fee ₹
                  {activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")} (
                  {activeCollege.fits_budget_cap
                    ? "Within Parent Budget Cap"
                    : "Reviewed above target cap"}
                  ) and applied waivers ({activeCollege.quota_applied}).
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-3.5 font-medium dark:border-[#3A251B] dark:bg-[#140D0A]">
                <input
                  type="checkbox"
                  checked={lockCheck2}
                  onChange={(e) => setLockCheck2(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1E6B52]"
                />
                <span>
                  2. <strong>City, Hostel Safety &amp; Choice Verified:</strong> Confirmed{" "}
                  {activeCollege.city}, {activeCollege.state} ({activeCollege.campus_safety_index || "Verified Campus & Hostel"}) under{" "}
                  <strong>{ffsChoice.toUpperCase()}</strong> with Student &amp; Parent consent.
                </span>
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLockConfirmModal(false)}
                className="min-h-[44px] rounded-xl border border-[#E5D9C5] px-4 py-2 text-sm font-semibold dark:border-[#3A251B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!lockCheck1 || !lockCheck2}
                onClick={executeSeatLockAndDownload}
                className="min-h-[44px] rounded-xl bg-[#1E6B52] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#185641] disabled:opacity-50"
              >
                Confirm Lock &amp; Download Kit PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {loanModalCollege && (
        <LoanEmiModal
          lang={lang}
          college={loanModalCollege}
          onClose={() => setLoanModalCollege(null)}
        />
      )}

      {branchModalCode && (
        <BranchRealityModal
          lang={lang}
          branchCode={branchModalCode}
          planB={result.planB}
          onClose={() => setBranchModalCode(null)}
        />
      )}

      {offerModalCollege && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <div>
                <h3 className="text-lg font-bold">
                  Two-Way Outreach &amp; Official Offer Summary
                </h3>
                <p className="text-xs font-semibold text-[#B47B2B]">
                  {offerModalCollege.short_name} • [{result.sarthiApplicationId}]
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfferModalCollege(null)}
                className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {comms
                .filter((c) => c.college_id === offerModalCollege.id)
                .map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="uppercase text-[#B47B2B]">
                        {c.direction} • {c.stage.replace(/_/g, " ")}
                      </span>
                      <span className="opacity-65">
                        {new Date(c.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 font-bold">{c.subject}</p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed opacity-85">
                      {c.message_body}
                    </p>
                  </div>
                ))}

              {comms.filter((c) => c.college_id === offerModalCollege.id)
                .length === 0 && (
                <p className="rounded-xl bg-[#F6F1E7] p-4 text-sm dark:bg-[#140D0A]">
                  Inquiry prepared for {offerModalCollege.short_name} ({offerModalCollege.admission_email}). Check/sync below for replies.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
              <button
                type="button"
                disabled={simulatingReply}
                onClick={() => handleSyncOrSimulateReply(offerModalCollege)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1E6B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#185641] disabled:opacity-60"
              >
                <span>
                  {simulatingReply
                    ? "Checking Inbound Reply..."
                    : "Sync / Check Official College Reply"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setOfferModalCollege(null)}
                className="min-h-[42px] rounded-xl border border-[#E5D9C5] px-4 py-2 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controlled Contact & Document Update Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3 dark:border-[#3A251B]">
              <h3 className="text-lg font-bold">{copy.updateContactBtn}</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Student Mobile
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-base dark:border-[#3A251B] dark:bg-[#140D0A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Parent Mobile
                </label>
                <input
                  type="tel"
                  value={editParentPhone}
                  onChange={(e) => setEditParentPhone(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-base dark:border-[#3A251B] dark:bg-[#140D0A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Telegram Chat ID (Optional — from @userinfobot)
                </label>
                <input
                  type="text"
                  placeholder="e.g., 123456789"
                  value={editTelegramChatId}
                  onChange={(e) => setEditTelegramChatId(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-base dark:border-[#3A251B] dark:bg-[#140D0A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Re-Upload / Add Certificate (PDF)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  onChange={handleReuploadDoc}
                  className="w-full text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateContactOrDocs(editPhone, editParentPhone);
                  if (onUpdateTelegramChatId) {
                    onUpdateTelegramChatId(editTelegramChatId.trim());
                  }
                  setShowEditModal(false);
                }}
                className="min-h-[48px] w-full rounded-xl bg-[#2C1810] px-4 py-2 text-base font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                Save Contact Updates
              </button>
            </div>
          </div>
        </div>
      )}

      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {copy.logsModalTitle}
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
