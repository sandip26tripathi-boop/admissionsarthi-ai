"use client";

import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileDown,
  FileSpreadsheet,
  FileText,
  Lock,
  Share2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { AutoAdmissionResult, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";
import {
  downloadChoiceFillingCsv,
  downloadClcSpotApplicationPdf,
  downloadProvisionalAdmissionLetterPdf,
} from "@/lib/pdf-generator";
import { CampusImage } from "@/components/CampusImage";

interface FinalActionDeskProps {
  lang: Language;
  student: StudentProfile;
  result: AutoAdmissionResult;
  onEditProfile: () => void;
}

export function FinalActionDesk({
  lang,
  student,
  result,
  onEditProfile,
}: FinalActionDeskProps) {
  const copy = t(lang).step2;
  const [selectedId, setSelectedId] = useState<string>(result.top5[0]?.id ?? "");
  const [feePaid, setFeePaid] = useState(false);
  const [seatLocked, setSeatLocked] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const activeCollege =
    result.top5.find((c) => c.id === selectedId) ?? result.top5[0];

  if (!activeCollege) return null;

  const isAwaited = student.jee_status === "awaited";
  const collegeDisplayName =
    lang === "hi" ? activeCollege.name_hi : activeCollege.name_en;

  const handleShareWhatsapp = () => {
    const msg =
      lang === "hi"
        ? `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} के लिए ${activeCollege.short_name} (${activeCollege.branch_code}) में ${activeCollege.quota_applied} के अंतर्गत सीट सुरक्षित! नेट फीस: ₹${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/वर्ष.`
        : `AdmissionSarthi AI (${result.sarthiApplicationId}): Admission seat secured for ${student.full_name} at ${activeCollege.short_name} (${activeCollege.branch_code}) under ${activeCollege.quota_applied}! Net Fee: ₹${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/yr.`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-6">
      {/* 3-State Minimal Dashboard Header */}
      <section className="rounded-3xl border border-[#C59B27]/40 bg-[#0B192C] p-6 text-[#FAF8F5] shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[#C59B27]/50 bg-[#C59B27]/15 px-3.5 py-1 font-mono text-xs font-bold text-[#D4AF37]">
              {copy.appIdLabel}: {result.sarthiApplicationId}
            </span>
            <button
              type="button"
              onClick={() => setShowLogsModal(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ClipboardList className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>{copy.viewLogsBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{copy.editDetails}</span>
          </button>
        </div>

        {/* Calm 3-Stage Status Tracker */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {copy.stages.map((label, idx) => (
            <div
              key={label}
              className={`rounded-2xl border p-3.5 text-xs ${
                idx === 2
                  ? "border-[#C59B27] bg-[#C59B27]/15 text-white"
                  : "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
              }`}
            >
              <div className="flex items-start gap-2 font-semibold leading-relaxed">
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    idx === 2 ? "text-[#D4AF37]" : "text-emerald-400"
                  }`}
                />
                <span>{label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Unlocked Quotas + Zero-Drop Plan-B Shield */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              {copy.unlockedQuotasLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {result.unlockedQuotas.map((q) => (
                <span
                  key={q}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-[#FAF8F5]"
                >
                  <ShieldCheck className="h-3 w-3 text-[#C59B27]" />
                  {q}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>{copy.planBLabel}</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-white">
              {lang === "hi" ? result.planB.pathway_hi : result.planB.pathway_en}
            </p>
            <p className="mt-0.5 text-[11px] text-[#FAF8F5]/75">
              {result.planB.backup_college} •{" "}
              {lang === "hi"
                ? result.planB.guarantee_note_hi
                : result.planB.guarantee_note_en}
            </p>
          </div>
        </div>
      </section>

      {/* Final Approvals Only */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Approval 1: Auto-Filled Form Ready for Fee Payment */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#132743]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE8] px-3 py-1 text-xs font-semibold text-[#0B192C] dark:bg-[#0B192C] dark:text-[#D4AF37]">
              <FileText className="h-3.5 w-3.5 text-[#C59B27]" />
              {copy.step1Badge}
            </span>

            <h2 className="mt-4 text-lg font-bold text-[#0B192C] dark:text-white">
              {isAwaited ? copy.step1TitleAwaited : copy.step1TitleDeclared}
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#0B192C]/75 dark:text-[#FAF8F5]/80">
              {copy.step1DescPrefix}{" "}
              <strong className="text-[#0B192C] dark:text-white">
                {isAwaited
                  ? result.trackedExams[0]
                  : `${activeCollege.counselling_authority} — ${activeCollege.short_name}`}
              </strong>{" "}
              {copy.step1DescMid}{" "}
              <strong className="text-[#0B192C] dark:text-white">
                ₹
                {(isAwaited
                  ? student.gender === "Female" || student.category !== "GEN"
                    ? 800
                    : 1000
                  : activeCollege.counselling_fee_inr
                ).toLocaleString("en-IN")}
              </strong>{" "}
              {copy.step1DescSuffix}
            </p>

            {/* Choice-Filling CSV + CLC Spot Form Exports */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadChoiceFillingCsv(
                    student,
                    result.top5,
                    result.sarthiApplicationId
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#0B192C] dark:text-[#FAF8F5]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#C59B27]" />
                <span>{copy.choiceCsvBtn}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadClcSpotApplicationPdf(
                    student,
                    activeCollege,
                    result.sarthiApplicationId
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#0B192C] dark:text-[#FAF8F5]"
              >
                <FileDown className="h-3.5 w-3.5 text-[#C59B27]" />
                <span>{copy.clcPdfBtn}</span>
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E6DFD3] pt-5 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowFormModal(true)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#0B192C]/20 bg-[#FAF8F5] px-4 py-2.5 text-xs font-bold text-[#0B192C] transition hover:bg-[#F3EFE8] dark:border-slate-600 dark:bg-[#0B192C] dark:text-[#FAF8F5]"
            >
              <FileText className="h-4 w-4 text-[#C59B27]" />
              <span>{copy.reviewFormBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setFeePaid(true)}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                feePaid
                  ? "bg-emerald-600 text-white"
                  : "bg-[#0B192C] text-[#FAF8F5] hover:bg-[#132743] dark:bg-[#C59B27] dark:text-[#0B192C]"
              }`}
            >
              {feePaid ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{copy.feePaidBadge}</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 text-[#C59B27] dark:text-[#0B192C]" />
                  <span>{copy.payFeeBtn}</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Approval 2: Final Seat Lock & Admission Confirmation */}
        <section className="overflow-hidden rounded-3xl border border-[#C59B27]/45 bg-white shadow-md dark:border-[#C59B27]/40 dark:bg-[#132743]">
          <CampusImage
            src={activeCollege.campus_image_url}
            alt={activeCollege.short_name}
            className="h-40 w-full"
          />

          <div className="p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B192C] px-3 py-1 text-xs font-semibold text-[#D4AF37]">
              <BadgeCheck className="h-3.5 w-3.5" />
              {copy.step2Badge}
            </span>

            <h2 className="mt-3 text-lg font-bold text-[#0B192C] dark:text-white">
              {copy.step2Title}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[#0B192C]/80 dark:text-[#FAF8F5]/85">
              {copy.step2DescPrefix}{" "}
              <strong className="text-[#0B192C] dark:text-white">
                {collegeDisplayName} — {activeCollege.branch_code}
              </strong>{" "}
              {copy.step2DescMid}{" "}
              <strong className="text-[#C59B27]">
                {activeCollege.quota_applied}
              </strong>
              . {copy.step2DescSuffix}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-[#FAF8F5] p-2.5 dark:bg-[#0B192C]">
                <span className="text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
                  {copy.netFeeLabel}
                </span>
                <p className="mt-0.5 font-bold text-[#0B192C] dark:text-white">
                  ₹{activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-2.5 dark:bg-[#0B192C]">
                <span className="text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
                  {copy.medianPkgLabel}
                </span>
                <p className="mt-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                  ₹{activeCollege.nirf_median_package_lpa} LPA
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-2.5 dark:bg-[#0B192C]">
                <span className="text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
                  {copy.placementLabel}
                </span>
                <p className="mt-0.5 font-bold text-[#0B192C] dark:text-white">
                  {activeCollege.three_year_placement_pct}%
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-2.5 dark:bg-[#0B192C]">
                <span className="text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
                  {copy.roiLabel}
                </span>
                <p className="mt-0.5 font-bold text-[#C59B27]">
                  {activeCollege.roi_score}%
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#E6DFD3] pt-4 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSeatLocked(true)}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  seatLocked
                    ? "bg-emerald-600 text-white"
                    : "bg-[#0B192C] text-[#FAF8F5] hover:bg-[#132743] dark:bg-[#C59B27] dark:text-[#0B192C]"
                }`}
              >
                <Lock className="h-4 w-4" />
                <span>
                  {seatLocked ? copy.seatLockedBadge : copy.confirmSeatBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadProvisionalAdmissionLetterPdf(
                    student,
                    activeCollege,
                    result.sarthiApplicationId
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#C59B27] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-bold text-[#0B192C] transition hover:bg-[#F3EFE8] dark:bg-[#0B192C] dark:text-[#FAF8F5]"
              >
                <FileDown className="h-4 w-4 text-[#C59B27]" />
                <span>{copy.downloadLetterBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsapp}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <Share2 className="h-4 w-4" />
                <span>{copy.whatsappBtn}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {result.top5.length > 1 && (
        <section className="rounded-2xl border border-[#E6DFD3] bg-white/80 p-4 dark:border-slate-800 dark:bg-[#132743]/70">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
            {copy.backupTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {result.top5.map((col) => {
              const active = col.id === activeCollege.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(col.id);
                    setSeatLocked(false);
                    setFeePaid(false);
                  }}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0B192C] text-[#FAF8F5] ring-1 ring-[#C59B27] dark:bg-[#C59B27] dark:text-[#0B192C]"
                      : "border border-[#E6DFD3] bg-[#FAF8F5] text-[#0B192C] hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#0B192C] dark:text-[#FAF8F5]"
                  }`}
                >
                  #{col.choice_priority} {col.short_name} ({col.branch_code}) •{" "}
                  {col.match_probability_pct}%
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Pre-Filled Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[#C59B27]/40 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#132743]">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3 dark:border-slate-700">
              <h3 className="text-base font-bold text-[#0B192C] dark:text-white">
                {copy.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ["Sarthi Application ID", result.sarthiApplicationId],
                ["Candidate Name", student.full_name],
                ["Email & Phone", `${student.email} | ${student.phone}`],
                ["DOB & Gender", `${student.dob} | ${student.gender}`],
                ["Domicile & Category", `${student.state} (${student.category})`],
                [
                  "Academic Status",
                  student.class_12_status === "passed"
                    ? `12th Passed (${student.pcm_percent ?? 0}% PCM)`
                    : `12th Appearing (10th: ${student.class_10_percent ?? 0}%, Exp PCM: ${student.class_12_expected_percent ?? 0}%)`,
                ],
                [
                  "Target Institution",
                  `${activeCollege.short_name} — ${activeCollege.branch_name}`,
                ],
                ["Quota Applied", activeCollege.quota_applied],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-4 rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 dark:bg-[#0B192C]"
                >
                  <span className="text-[#0B192C]/65 dark:text-[#FAF8F5]/65">{k}</span>
                  <span className="text-right font-bold text-[#0B192C] dark:text-white">
                    {v}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="min-h-[40px] rounded-xl border border-[#E6DFD3] px-4 py-2 text-xs font-semibold text-[#0B192C] dark:border-slate-700 dark:text-[#FAF8F5]"
              >
                {copy.modalClose}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeePaid(true);
                  setShowFormModal(false);
                }}
                className="min-h-[40px] rounded-xl bg-[#0B192C] px-4 py-2 text-xs font-bold text-[#FAF8F5] dark:bg-[#C59B27] dark:text-[#0B192C]"
              >
                {copy.modalConfirmPay}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof-of-Work Backend Activity Log Modal */}
      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[#C59B27]/40 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#132743]">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3 dark:border-slate-700">
              <h3 className="text-base font-bold text-[#0B192C] dark:text-white">
                {copy.logsModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {result.proofLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-3.5 text-xs dark:border-slate-700 dark:bg-[#0B192C]"
                >
                  <div className="flex items-center justify-between font-bold text-[#0B192C] dark:text-[#D4AF37]">
                    <span>{log.engine}</span>
                    <span className="font-mono text-[11px] text-[#0B192C]/60 dark:text-[#FAF8F5]/60">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-[#0B192C]/80 dark:text-[#FAF8F5]/85">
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
