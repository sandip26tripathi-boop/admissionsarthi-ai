"use client";

import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  FileDown,
  Share2,
  X,
} from "lucide-react";
import { AutoAdmissionResult, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { downloadProvisionalAdmissionLetterPdf } from "@/lib/pdf-generator";
import { CampusImage } from "@/components/CampusImage";

interface FinalAdmissionResultProps {
  lang: Language;
  student: StudentProfile;
  result: AutoAdmissionResult;
  onEditApplication: () => void;
}

export function FinalAdmissionResult({
  lang,
  student,
  result,
  onEditApplication,
}: FinalAdmissionResultProps) {
  const copy = t(lang).resultScreen;
  const [selectedId, setSelectedId] = useState<string>(result.top5[0]?.id ?? "");
  const [showLogsModal, setShowLogsModal] = useState(false);

  const activeCollege =
    result.top5.find((c) => c.id === selectedId) ?? result.top5[0];

  if (!activeCollege) return null;

  const collegeName =
    lang === "hi" ? activeCollege.name_hi : activeCollege.name_en;

  const handleShareWhatsapp = () => {
    const msg =
      lang === "hi"
        ? `AdmissionSarthi AI (${result.sarthiApplicationId}): ${student.full_name} का फाइनल एडमिशन परिणाम तैयार है — ${activeCollege.short_name} (${activeCollege.branch_code}) | कोटा: ${activeCollege.quota_applied} | नेट फीस: ₹${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/वर्ष।`
        : `AdmissionSarthi AI (${result.sarthiApplicationId}): Final Admission Result ready for ${student.full_name} — ${activeCollege.short_name} (${activeCollege.branch_code}) | Quota: ${activeCollege.quota_applied} | Net Fee: ₹${activeCollege.effective_annual_fee_inr.toLocaleString("en-IN")}/yr.`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-7">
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
                  onClick={onEditApplication}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-1.5 text-sm font-semibold text-[#2C1810] hover:bg-[#E5D9C5]/60 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{copy.editBtn}</span>
                </button>
              </div>
            </div>

            <h1 className="mt-5 text-[28px] font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[36px]">
              {copy.title}
            </h1>
            <p className="mt-2 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              {copy.subtitle}
            </p>

            <div className="mt-6 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-5 dark:border-[#3A251B] dark:bg-[#140D0A]">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#B47B2B]">
                {copy.collegeLabel}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {collegeName}
              </h2>
              <p className="mt-1 text-base font-semibold text-[#1E6B52] dark:text-emerald-300">
                {copy.branchLabel}: {activeCollege.branch_name} ({activeCollege.branch_code})
              </p>
              <p className="mt-2 flex items-center gap-2 text-base font-medium text-[#2C1810] dark:text-[#F6F1E7]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E6B52]" />
                <span>
                  {copy.quotaLabel}: <strong>{activeCollege.quota_applied}</strong>
                </span>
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

            <p className="mt-5 text-base font-medium text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              <CheckCircle2 className="mr-2 inline h-5 w-5 text-[#1E6B52]" />
              {copy.preFilledNotice}{" "}
              <strong>{activeCollege.counselling_authority}</strong>.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadProvisionalAdmissionLetterPdf(
                    student,
                    activeCollege,
                    result.sarthiApplicationId
                  )
                }
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-[#2C1810] px-6 py-3 text-base font-bold text-[#FFFDF9] shadow-md transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <FileDown className="h-5 w-5 text-[#D4A359] dark:text-[#140D0A]" />
                <span>{copy.downloadBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsapp}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-[#1E6B52] px-6 py-3 text-base font-bold text-white shadow-md transition hover:bg-[#185641]"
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
                  {col.short_name} ({col.branch_code}) • {col.match_probability_pct}%
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Optional Subtle Backend Activity Log Modal */}
      {showLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:p-7">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
              <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {copy.logsModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="rounded-lg p-1.5 text-[#2C1810]/60 hover:bg-[#F6F1E7] dark:text-[#F6F1E7]/60"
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
                    <span className="font-mono text-xs text-[#2C1810]/60 dark:text-[#F6F1E7]/60">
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
