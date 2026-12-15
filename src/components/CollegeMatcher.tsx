"use client";

import { useState } from "react";
import {
  Award,
  Building2,
  CheckCircle2,
  Mail,
  Send,
  TrendingUp,
  X,
} from "lucide-react";
import { CollegeMatch, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface CollegeMatcherProps {
  lang: Language;
  student: StudentProfile;
  colleges: CollegeMatch[];
  onSendOutreach: (collegeId: string, subject: string, body: string) => void;
}

export function CollegeMatcher({
  lang,
  student,
  colleges,
  onSendOutreach,
}: CollegeMatcherProps) {
  const copy = t(lang).colleges;
  const [bucket, setBucket] = useState<"all" | "dream" | "target" | "backup">("all");
  const [activeCollege, setActiveCollege] = useState<CollegeMatch | null>(null);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  const filtered = colleges.filter((c) =>
    bucket === "all" ? true : c.tier_bucket === bucket
  );

  const openEmailModal = (college: CollegeMatch) => {
    const subject = `Admission & TFW/CLC Seat Inquiry — ${student.full_name} (JEE ${student.jee_main_percentile}%ile, ${student.state})`;
    const body = `Respected Admission Officer (${college.short_name}),\n\nI am ${student.full_name} from ${student.district}, ${student.state} (Class 12 PCM: ${student.pcm_percent}%, JEE Main CRL Rank: ${student.jee_main_crl_rank}, Category: ${student.category}).\n\nMy verified family income is ₹${student.annual_family_income_inr.toLocaleString("en-IN")} (TFW & MMVY eligible). I am keen to apply for ${college.branch_name} (${college.branch_code}) under ${college.counselling_authority}.\n\nCould you please confirm current seat availability (including TFW / Spot / CLC rounds) and exact fee waiver documentation?\n\nRegards,\n${student.full_name}\n${student.phone}`;

    setActiveCollege(college);
    setEmailSubject(subject);
    setEmailBody(body);
  };

  const handleConfirmSend = () => {
    if (!activeCollege) return;
    onSendOutreach(activeCollege.id, emailSubject, emailBody);
    setActiveCollege(null);
  };

  const bucketColors: Record<CollegeMatch["tier_bucket"], string> = {
    dream: "bg-purple-50 text-purple-700 ring-purple-200",
    target: "bg-blue-50 text-blue-700 ring-blue-200",
    backup: "bg-emerald-50 text-emerald-700 ring-emerald-200",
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
              ["all", copy.bucketAll],
              ["dream", copy.bucketDream],
              ["target", copy.bucketTarget],
              ["backup", copy.bucketBackup],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBucket(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                bucket === key
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((college) => {
          const isSent =
            college.outreach_status === "sent" || college.outreach_status === "replied";

          return (
            <div
              key={college.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ring-1 ${
                          bucketColors[college.tier_bucket]
                        }`}
                      >
                        {college.tier_bucket}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {college.counselling_authority} • {college.city}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">
                      {lang === "hi" ? college.name_hi : college.name_en}
                    </h3>
                    <p className="text-xs font-semibold text-blue-700">
                      {college.branch_name} ({college.branch_code})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      {college.nirf_rank
                        ? `${copy.nirf} #${college.nirf_rank}`
                        : copy.unranked}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <span className="text-slate-500">{copy.annualFee}</span>
                    <p className="mt-0.5 font-bold text-slate-900">
                      ₹{college.annual_tuition_fee_inr.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <span className="text-slate-500">{copy.avgPackage}</span>
                    <p className="mt-0.5 font-bold text-emerald-700">
                      ₹{college.avg_package_lpa} LPA
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <span className="text-slate-500">{copy.roiScore}</span>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-blue-700">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {college.roi_score}%
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <span className="text-slate-500">{copy.vacantClc}</span>
                    <p className="mt-0.5 font-bold text-amber-700">
                      {college.vacant_seats_spot_clc} seats
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">
                    {copy.closingRank}:{" "}
                    <strong>{college.closing_rank_applicable.toLocaleString("en-IN")}</strong>
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700">
                    {copy.probability}: <strong>{college.match_probability_pct}%</strong>
                  </span>
                  {college.tfw_seats_available &&
                    student.annual_family_income_inr <= 800000 && (
                      <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                        {copy.tfwFree}
                      </span>
                    )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Building2 className="h-3.5 w-3.5" />
                  {college.admission_email}
                </span>

                <button
                  type="button"
                  onClick={() => openEmailModal(college)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isSent
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
                >
                  {isSent ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{copy.emailSentBtn}</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-3.5 w-3.5" />
                      <span>{copy.draftEmailBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {activeCollege && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">{copy.modalTitle}</h3>
              <button
                type="button"
                onClick={() => setActiveCollege(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {copy.modalTo}
                </label>
                <input
                  type="text"
                  readOnly
                  value={activeCollege.admission_email}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {copy.modalSubject}
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {copy.modalBody}
                </label>
                <textarea
                  rows={7}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setActiveCollege(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copy.modalClose}
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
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
