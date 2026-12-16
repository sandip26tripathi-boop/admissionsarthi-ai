"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileDown,
  FileSpreadsheet,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  AutoAdmissionResult,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { t } from "@/lib/i18n";
import {
  downloadChoiceFillingCsv,
  downloadProvisionalAdmissionLetterPdf,
} from "@/lib/pdf-generator";
import { CampusImage } from "@/components/CampusImage";

interface CounsellingDeskProps {
  lang: Language;
  student: StudentProfile;
  documents: DocumentItem[];
  result: AutoAdmissionResult;
  onUpdateContactOrDocs: (
    updatedPhone: string,
    updatedParentPhone: string,
    newDoc?: DocumentItem
  ) => void;
}

export function CounsellingDesk({
  lang,
  student,
  documents,
  result,
  onUpdateContactOrDocs,
}: CounsellingDeskProps) {
  const copy = t(lang).counsellingDesk;
  const [selectedId, setSelectedId] = useState<string>(result.top5[0]?.id ?? "");
  const [ffsChoice, setFfsChoice] = useState<"freeze" | "float" | "slide">("freeze");
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPhone, setEditPhone] = useState(student.phone);
  const [editParentPhone, setEditParentPhone] = useState(student.parent_phone);

  const activeCollege =
    result.top5.find((c) => c.id === selectedId) ?? result.top5[0];

  if (!activeCollege) return null;

  const hasDiscrepancy = documents.some(
    (d) => d.verification_status === "expired" || d.verification_status === "mismatch"
  );

  const collegeName =
    lang === "hi" ? activeCollege.name_hi : activeCollege.name_en;

  const handleSeatFreezeOrDownload = async () => {
    downloadProvisionalAdmissionLetterPdf(
      student,
      activeCollege,
      result.sarthiApplicationId
    );
    await fetch("/api/notifications/trigger", {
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
    }).catch(() => null);
  };

  const handleShareWhatsapp = () => {
    const msg =
      lang === "hi"
        ? `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} — ${activeCollege.short_name} (${activeCollege.branch_code}) | निर्णय: ${ffsChoice.toUpperCase()} | कोटा: ${activeCollege.quota_applied} | रिपोर्टिंग: ${activeCollege.reporting_date}`
        : `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} — ${activeCollege.short_name} (${activeCollege.branch_code}) | Choice: ${ffsChoice.toUpperCase()} | Quota: ${activeCollege.quota_applied} | Reporting: ${activeCollege.reporting_date}`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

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
      {/* Main Active Counselling Card */}
      <section className="overflow-hidden rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] shadow-xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-9 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#1E6B52] px-4 py-1.5 text-sm font-bold text-white">
                  <BadgeCheck className="h-4 w-4" />
                  {copy.verifiedBadge}
                </span>
                <span className="rounded-full border border-[#B47B2B]/50 bg-[#F6F1E7] px-3.5 py-1.5 font-mono text-sm font-bold text-[#2C1810] dark:bg-[#140D0A] dark:text-[#D4A359]">
                  {copy.appIdLabel}: {result.sarthiApplicationId}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
              </div>
            </div>

            <h1 className="mt-5 text-[28px] font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[34px]">
              {copy.title}
            </h1>
            <p className="mt-2 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              {copy.subtitle}
            </p>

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

            {/* Matched College Summary */}
            <div className="mt-5 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-5 dark:border-[#3A251B] dark:bg-[#140D0A]">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#B47B2B]">
                {copy.collegeLabel}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {collegeName}
              </h2>
              <p className="mt-1 text-base font-semibold text-[#1E6B52] dark:text-emerald-300">
                {copy.branchLabel}: {activeCollege.branch_name} ({activeCollege.branch_code})
              </p>
              <p className="mt-2 text-base text-[#2C1810] dark:text-[#F6F1E7]">
                {copy.quotaLabel}: <strong>{activeCollege.quota_applied}</strong>
              </p>
              <p className="mt-1 text-sm text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                {copy.reportingDateLabel}:{" "}
                <strong>{activeCollege.reporting_date}</strong> •{" "}
                {activeCollege.address}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]">
                <span className="text-sm text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  {copy.netFeeLabel}
                </span>
                <p className="mt-1 text-xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                  ₹{activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]">
                <span className="text-sm text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  {copy.medianLabel}
                </span>
                <p className="mt-1 text-xl font-extrabold text-[#1E6B52] dark:text-emerald-300">
                  ₹{activeCollege.nirf_median_package_lpa} LPA
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]">
                <span className="text-sm text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  {copy.placementLabel}
                </span>
                <p className="mt-1 text-xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                  {activeCollege.three_year_placement_pct}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]">
                <span className="text-sm text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  {copy.roiLabel}
                </span>
                <p className="mt-1 text-xl font-extrabold text-[#B47B2B]">
                  {activeCollege.roi_score}%
                </p>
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
                onClick={() =>
                  downloadChoiceFillingCsv(
                    student,
                    result.top5,
                    result.sarthiApplicationId
                  )
                }
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#B47B2B] bg-[#FFFDF9] px-5 py-3 text-base font-bold text-[#2C1810] transition hover:bg-[#F6F1E7] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              >
                <FileSpreadsheet className="h-5 w-5 text-[#B47B2B]" />
                <span>{copy.choiceCsvBtn}</span>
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

      {result.top5.length > 1 && (
        <section className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
          <p className="mb-3 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
            {copy.otherOptionsTitle}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {result.top5.map((col) => {
              const active = col.id === activeCollege.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedId(col.id)}
                  className={`min-h-[46px] rounded-xl px-4 py-2 text-[15px] font-semibold transition ${
                    active
                      ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                      : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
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
