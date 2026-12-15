"use client";

import { useState } from "react";
import {
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileDown,
  Lock,
  Mail,
  Phone,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
} from "lucide-react";
import { CollegeMatch, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { pickLang } from "@/lib/lang-utils";
import { downloadSpotAdmissionFormPdf } from "@/lib/pdf-generator";

interface AdmissionActionDeskProps {
  lang: Language;
  student: StudentProfile;
  colleges: CollegeMatch[];
  onSendOutreach: (collegeId: string, subject: string, body: string) => Promise<void>;
  onSimulateOffer: (collegeId: string) => void;
  onConfirmSeat: (collegeId: string) => void;
}

export function AdmissionActionDesk({
  lang,
  student,
  colleges,
  onSendOutreach,
  onSimulateOffer,
  onConfirmSeat,
}: AdmissionActionDeskProps) {
  const copy = t(lang).desk;
  const [activeCollege, setActiveCollege] = useState<CollegeMatch | null>(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [sending, setSending] = useState(false);

  const openEmailModal = (college: CollegeMatch) => {
    const subject = `Verified Admission & TFW/CLC Seat Inquiry — ${student.full_name} (JEE ${student.jee_main_percentile}%ile, ${student.state})`;
    const body = `Respected ${college.nodal_officer.name} (${college.short_name}),

I am ${student.full_name} from ${student.district}, ${student.state} (Class 12 PCM: ${student.pcm_percent}%, JEE CRL Rank: ${student.jee_main_crl_rank}, Category: ${student.category}).

My DigiLocker-verified annual family income is ₹${student.annual_family_income_inr.toLocaleString("en-IN")} (${
      student.annual_family_income_inr <= 800000
        ? "TFW & MMVY Fee Waiver Eligible"
        : "Standard Fee Bracket"
    }).

I am applying for ${college.branch_name} (${college.branch_code}) under ${college.counselling_authority}. Kindly share confirmation regarding the ${college.vacant_seats_spot_clc} reported Spot/CLC seats, fee-waiver verification, and provisional seat-lock timeline.

Regards,
${student.full_name}
Mobile: ${student.phone} | Email: ${student.email}`;

    setActiveCollege(college);
    setEmailSubject(subject);
    setEmailBody(body);
  };

  const handleDispatch = async () => {
    if (!activeCollege) return;
    setSending(true);
    try {
      await onSendOutreach(activeCollege.id, emailSubject, emailBody);
      setActiveCollege(null);
    } finally {
      setSending(false);
    }
  };

  const bucketStyles: Record<CollegeMatch["tier_bucket"], string> = {
    dream:
      "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:ring-purple-800",
    target:
      "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800",
    backup:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800",
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {copy.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800">
              <Lock className="h-3 w-3" />
              {copy.top5Badge}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {colleges.map((college, index) => {
          const isConfirmed = college.outreach_status === "confirmed";
          const hasOffer = college.outreach_status === "provisional_offer";
          const isSent =
            college.outreach_status === "sent" ||
            hasOffer ||
            isConfirmed;

          return (
            <article
              key={college.id}
              className={`rounded-2xl border p-5 shadow-sm transition ${
                isConfirmed
                  ? "border-emerald-400 bg-emerald-50/40 dark:border-emerald-700 dark:bg-emerald-950/20"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              {/* Provisional Offer or Confirmed Banner */}
              {(hasOffer || isConfirmed) && (
                <div
                  className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                    isConfirmed
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-800"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="h-4 w-4 shrink-0" />
                    {isConfirmed
                      ? copy.confirmedBadge
                      : `${copy.offerBanner} (${college.provisional_offer_code ?? "PROV-2026"})`}
                  </span>
                  {college.reply_summary_en && !isConfirmed && (
                    <span className="font-normal">
                      {pickLang(
                        lang,
                        college.reply_summary_en,
                        college.reply_summary_hi ?? college.reply_summary_en,
                        college.reply_summary_bho ?? college.reply_summary_en
                      )}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white dark:bg-blue-600">
                      #{index + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ring-1 ${
                        bucketStyles[college.tier_bucket]
                      }`}
                    >
                      {college.tier_bucket}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {college.counselling_authority} • {college.city}, {college.state}
                    </span>
                  </div>

                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                    {pickLang(lang, college.name_en, college.name_hi, college.name_bho)}
                  </h3>
                  <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                    {college.branch_name} ({college.branch_code})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Award className="h-3.5 w-3.5 text-amber-500" />
                    {college.nirf_rank
                      ? `${copy.nirf} #${college.nirf_rank}`
                      : copy.unranked}
                  </span>
                </div>
              </div>

              {/* Placement & ROI Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.effectiveFee}
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    ₹{college.effective_annual_fee_inr.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.medianPkg}
                  </span>
                  <p className="mt-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                    ₹{college.nirf_median_package_lpa} LPA
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.placement3Yr}
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {college.three_year_placement_pct}%
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.roiScore}
                  </span>
                  <p className="mt-0.5 flex items-center gap-1 font-bold text-blue-700 dark:text-blue-400">
                    <TrendingUp className="h-3.5 w-3.5" />
                    {college.roi_score}%
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.prob}
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {college.match_probability_pct}%
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50/70 p-3 dark:bg-amber-950/40">
                  <span className="text-amber-700 dark:text-amber-300">
                    {copy.vacantClc}
                  </span>
                  <p className="mt-0.5 font-bold text-amber-800 dark:text-amber-200">
                    {college.vacant_seats_spot_clc} seats
                  </p>
                </div>
              </div>

              {/* Spot / CLC Nodal Officer Kit + Action Buttons */}
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 lg:flex-row lg:items-center">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                    <UserCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    <span>
                      {copy.nodalOfficer}: {college.nodal_officer.name}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {college.nodal_officer.phone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3 w-3" /> {college.nodal_officer.clc_desk_hours}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadSpotAdmissionFormPdf(student, college)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <FileDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{copy.spotPdfBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEmailModal(college)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      isSent
                        ? "border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{copy.outreachBtn}</span>
                  </button>

                  {college.outreach_status === "sent" && (
                    <button
                      type="button"
                      onClick={() => onSimulateOffer(college.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-600"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{copy.provisionalBtn}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onConfirmSeat(college.id)}
                    disabled={isConfirmed}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      isConfirmed
                        ? "bg-emerald-600 text-white opacity-95"
                        : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {isConfirmed ? copy.confirmedBadge : copy.confirmSeatBtn}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Outreach Modal */}
      {activeCollege && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {copy.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setActiveCollege(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {copy.modalTo}
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${activeCollege.nodal_officer.name} <${activeCollege.admission_email}>`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {copy.modalSubject}
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {copy.modalBody}
                </label>
                <textarea
                  rows={8}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveCollege(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copy.modalClose}
              </button>
              <button
                type="button"
                onClick={handleDispatch}
                disabled={sending}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{copy.modalSendConfirm}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
