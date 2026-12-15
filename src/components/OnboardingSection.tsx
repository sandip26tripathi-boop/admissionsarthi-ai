"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileUp,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AdmissionRegion,
  Category,
  Class12Status,
  DocumentItem,
  Gender,
  JeeStatus,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { t } from "@/lib/i18n";
import { HERO_CAMPUS_IMAGE, HERO_STUDENT_IMAGE } from "@/lib/mock-data";
import { CampusImage } from "@/components/CampusImage";

interface OnboardingSectionProps {
  lang: Language;
  profile: StudentProfile;
  documents: DocumentItem[];
  isActivating: boolean;
  onAddDocument: (doc: DocumentItem) => void;
  onActivate: (updatedProfile: StudentProfile) => Promise<void>;
}

const CATEGORIES: Category[] = ["GEN", "OBC", "SC", "ST", "EWS"];
const STATES = [
  "Madhya Pradesh",
  "Uttar Pradesh",
  "Bihar",
  "Maharashtra",
  "Rajasthan",
  "Delhi",
  "Karnataka",
  "Gujarat",
];
const BRANCHES = [
  { code: "CSE", label: "Computer Science (CSE)" },
  { code: "AI_ML", label: "AI & Machine Learning" },
  { code: "IT", label: "Information Technology" },
  { code: "ECE", label: "Electronics & Comm. (ECE)" },
  { code: "ME", label: "Mechanical Engineering" },
];

export function OnboardingSection({
  lang,
  profile,
  documents,
  isActivating,
  onAddDocument,
  onActivate,
}: OnboardingSectionProps) {
  const copy = t(lang);
  const [form, setForm] = useState<StudentProfile>(profile);
  const [docType, setDocType] = useState<DocumentItem["doc_type"]>("marksheet_12");
  const [isParsing, setIsParsing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const isTfwEligible =
    form.annual_family_income_inr !== null &&
    form.annual_family_income_inr <= 800000;

  const isFemale = form.gender === "Female";

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    try {
      const res = await fetch("/api/documents/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          docType,
          source: "digilocker_pdf",
          studentName: form.full_name || "Student",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { document: DocumentItem };
        onAddDocument(data.document);
        if (data.document.extracted_pcm_percent) {
          setForm((prev) =>
            prev.class_12_status === "passed"
              ? { ...prev, pcm_percent: data.document.extracted_pcm_percent! }
              : {
                  ...prev,
                  class_12_expected_percent: data.document.extracted_pcm_percent!,
                }
          );
        }
        if (data.document.extracted_income_inr !== undefined) {
          setForm((prev) => ({
            ...prev,
            annual_family_income_inr: data.document.extracted_income_inr!,
          }));
        }
      }
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  };

  const validateForm = (): boolean => {
    if (
      !form.full_name.trim() ||
      !form.dob ||
      !form.gender ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.state ||
      !form.category ||
      form.annual_family_income_inr === null ||
      form.preferred_branches.length === 0 ||
      form.max_annual_budget_inr === null
    ) {
      return false;
    }

    if (form.class_12_status === "passed" && form.pcm_percent === null) {
      return false;
    }

    if (
      form.class_12_status === "appearing" &&
      (form.class_10_percent === null || form.class_12_expected_percent === null)
    ) {
      return false;
    }

    if (
      form.jee_status === "declared" &&
      (form.jee_main_percentile === null || form.jee_main_crl_rank === null)
    ) {
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      setValidationError(copy.validationAlert);
      return;
    }
    setValidationError(null);
    await onActivate(form);
  };

  const inputClass =
    "w-full min-h-[44px] rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#0B192C] placeholder:text-[#0B192C]/40 transition focus:border-[#C59B27] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C59B27]/25 dark:border-slate-700 dark:bg-[#0B192C] dark:text-[#FAF8F5] dark:placeholder:text-[#FAF8F5]/35 dark:focus:border-[#C59B27]";

  const labelClass =
    "mb-1.5 block text-xs font-semibold text-[#0B192C]/85 dark:text-[#FAF8F5]/85";

  const requiredStar = <span className="text-rose-600"> *</span>;

  return (
    <div className="space-y-8">
      {/* Luxury Hero Banner */}
      <section className="overflow-hidden rounded-3xl border border-[#C59B27]/25 bg-[#0B192C] text-[#FAF8F5] shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C59B27]/40 bg-[#C59B27]/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#D4AF37]">
              <Sparkles className="h-3.5 w-3.5" />
              {copy.heroBadge}
            </span>

            <h1 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              {copy.heroTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#FAF8F5]/85 sm:text-base">
              {copy.heroTagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-3 lg:col-span-5 lg:p-4">
            <CampusImage
              src={HERO_CAMPUS_IMAGE}
              alt="Premier Indian Engineering Campus"
              className="h-44 rounded-2xl sm:h-56 lg:h-full"
            />
            <CampusImage
              src={HERO_STUDENT_IMAGE}
              alt="Indian Engineering Students on Campus"
              className="h-44 rounded-2xl sm:h-56 lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Blank, Mandatory & Smart Conditional Onboarding Form */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#132743] sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD3] pb-4 dark:border-slate-700">
          <div>
            <h2 className="text-xl font-bold text-[#0B192C] dark:text-[#FAF8F5]">
              {copy.formTitle}
            </h2>
            <p className="mt-0.5 text-sm text-[#0B192C]/65 dark:text-[#FAF8F5]/70">
              {copy.formSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isTfwEligible && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C59B27]" />
                {copy.fields.tfwActive}
              </span>
            )}
            {isFemale && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE8] px-3 py-1 text-xs font-semibold text-[#0B192C] ring-1 ring-[#C59B27]/50 dark:bg-[#0B192C] dark:text-[#D4AF37]">
                <Sparkles className="h-3.5 w-3.5 text-[#C59B27]" />
                {copy.fields.femaleQuotaActive}
              </span>
            )}
          </div>
        </div>

        {validationError && (
          <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>
                {copy.fields.fullName}
                {requiredStar}
              </label>
              <input
                type="text"
                required
                placeholder={copy.fields.fullNamePlaceholder}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.phone}
                {requiredStar}
              </label>
              <input
                type="tel"
                required
                placeholder={copy.fields.phonePlaceholder}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.email}
                {requiredStar}
              </label>
              <input
                type="email"
                required
                placeholder={copy.fields.emailPlaceholder}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.dob}
                {requiredStar}
              </label>
              <input
                type="date"
                required
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.gender}
                {requiredStar}
              </label>
              <select
                required
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as Gender | "" })
                }
                className={inputClass}
              >
                <option value="">{copy.fields.genderSelect}</option>
                <option value="Female">{copy.fields.female}</option>
                <option value="Male">{copy.fields.male}</option>
                <option value="Other">{copy.fields.other}</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.state}
                {requiredStar}
              </label>
              <select
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className={inputClass}
              >
                <option value="">{copy.fields.stateSelect}</option>
                {STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.category}
                {requiredStar}
              </label>
              <select
                required
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as Category | "" })
                }
                className={inputClass}
              >
                <option value="">{copy.fields.categorySelect}</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.income}
                {requiredStar}
              </label>
              <input
                type="number"
                min={0}
                required
                placeholder={copy.fields.incomePlaceholder}
                value={form.annual_family_income_inr ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    annual_family_income_inr:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.branch}
                {requiredStar}
              </label>
              <select
                required
                value={form.preferred_branches[0] ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferred_branches: e.target.value ? [e.target.value] : [],
                  })
                }
                className={inputClass}
              >
                <option value="">{copy.fields.branchSelect}</option>
                {BRANCHES.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                {copy.fields.budget}
                {requiredStar}
              </label>
              <input
                type="number"
                min={10000}
                required
                placeholder={copy.fields.budgetPlaceholder}
                value={form.max_annual_budget_inr ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    max_annual_budget_inr:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Conditional Block 1: Class 12th Status */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-4 dark:border-slate-700 dark:bg-[#0B192C]/70">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={labelClass}>
                  {copy.fields.class12Status}
                  {requiredStar}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["appearing", copy.fields.appearing2027],
                      ["passed", copy.fields.passed],
                    ] as [Class12Status, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setForm({ ...form, class_12_status: val })}
                      className={`min-h-[44px] rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        form.class_12_status === val
                          ? "bg-[#0B192C] text-[#FAF8F5] ring-1 ring-[#C59B27] dark:bg-[#C59B27] dark:text-[#0B192C]"
                          : "border border-[#E6DFD3] bg-white text-[#0B192C] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {form.class_12_status === "passed" ? (
                <div>
                  <label className={labelClass}>
                    {copy.fields.pcm}
                    {requiredStar}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    placeholder={copy.fields.pcmPlaceholder}
                    value={form.pcm_percent ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        pcm_percent:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className={labelClass}>
                      {copy.fields.class10}
                      {requiredStar}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      required
                      placeholder={copy.fields.class10Placeholder}
                      value={form.class_10_percent ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          class_10_percent:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      {copy.fields.expectedPcm}
                      {requiredStar}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      required
                      placeholder={copy.fields.expectedPcmPlaceholder}
                      value={form.class_12_expected_percent ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          class_12_expected_percent:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Conditional Block 2: JEE / Entrance Status + Region */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-4 dark:border-slate-700 dark:bg-[#0B192C]/70">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div>
                <label className={labelClass}>
                  {copy.fields.jeeStatus}
                  {requiredStar}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["awaited", copy.fields.resultAwaited],
                      ["declared", copy.fields.resultDeclared],
                    ] as [JeeStatus, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setForm({ ...form, jee_status: val })}
                      className={`min-h-[44px] rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        form.jee_status === val
                          ? "bg-[#0B192C] text-[#FAF8F5] ring-1 ring-[#C59B27] dark:bg-[#C59B27] dark:text-[#0B192C]"
                          : "border border-[#E6DFD3] bg-white text-[#0B192C] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  {copy.fields.region}
                  {requiredStar}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["home_state", copy.fields.regionHome],
                      ["all_india", copy.fields.regionAllIndia],
                    ] as [AdmissionRegion, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setForm({ ...form, preferred_region: val })}
                      className={`min-h-[44px] rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        form.preferred_region === val
                          ? "bg-[#0B192C] text-[#FAF8F5] ring-1 ring-[#C59B27] dark:bg-[#C59B27] dark:text-[#0B192C]"
                          : "border border-[#E6DFD3] bg-white text-[#0B192C] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {form.jee_status === "declared" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>
                      {copy.fields.jeeScore}
                      {requiredStar}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      required
                      placeholder={copy.fields.jeeScorePlaceholder}
                      value={form.jee_main_percentile ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          jee_main_percentile:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      {copy.fields.jeeRank}
                      {requiredStar}
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      placeholder={copy.fields.jeeRankPlaceholder}
                      value={form.jee_main_crl_rank ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          jee_main_crl_rank:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              )}
            </div>

            {form.jee_status === "declared" ? (
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0B192C] dark:text-[#FAF8F5]">
                <input
                  type="checkbox"
                  checked={form.targeting_jee_advanced}
                  onChange={(e) =>
                    setForm({ ...form, targeting_jee_advanced: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#C59B27]"
                />
                <span>{copy.fields.targetingAdv}</span>
              </label>
            ) : (
              <p className="mt-3 rounded-xl border border-[#C59B27]/35 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#0B192C]/80 dark:bg-[#132743] dark:text-[#FAF8F5]/85">
                {copy.fields.awaitedNotice}
              </p>
            )}
          </div>

          {/* DigiLocker PDF Upload */}
          <div className="rounded-2xl border border-dashed border-[#C59B27]/60 bg-[#FAF8F5] p-4 dark:bg-[#0B192C]/60">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#0B192C] dark:text-[#FAF8F5]">
                  {copy.fields.digilocker}
                </span>
                <p className="text-[11px] text-[#0B192C]/65 dark:text-[#FAF8F5]/65">
                  {copy.fields.digilockerHint}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={docType}
                  onChange={(e) =>
                    setDocType(e.target.value as DocumentItem["doc_type"])
                  }
                  className="min-h-[38px] rounded-xl border border-[#E6DFD3] bg-white px-2.5 text-xs text-[#0B192C] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5]"
                >
                  <option value="marksheet_12">12th Marksheet</option>
                  <option value="marksheet_10">10th Marksheet</option>
                  <option value="income_cert">Income Certificate</option>
                  <option value="caste_cert">Caste / EWS Cert</option>
                  <option value="domicile_cert">Domicile Cert</option>
                  <option value="jee_scorecard">JEE Scorecard</option>
                </select>

                <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#C59B27] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B192C] transition hover:bg-[#F3EFE8] dark:bg-[#132743] dark:text-[#FAF8F5]">
                  {isParsing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C59B27]" />
                  ) : (
                    <FileUp className="h-3.5 w-3.5 text-[#C59B27]" />
                  )}
                  <span>
                    {isParsing ? copy.fields.parsingPdf : copy.fields.choosePdf}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg"
                    onChange={handleFileUpload}
                    disabled={isParsing}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {documents.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {documents.map((doc) => {
                  const ok = doc.verification_status === "verified";
                  return (
                    <span
                      key={doc.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        ok
                          ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
                      }`}
                    >
                      {ok ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      <span>{doc.file_name}</span>
                      <span>•</span>
                      <span>
                        {doc.name_matched
                          ? copy.fields.nameMatched
                          : copy.fields.nameMismatch}
                      </span>
                      <span>•</span>
                      <span>
                        {doc.is_expired
                          ? copy.fields.expiredDoc
                          : copy.fields.validDoc}
                      </span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isActivating}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#0B192C] px-6 py-3.5 text-sm font-bold text-[#FAF8F5] shadow-md ring-1 ring-[#C59B27]/50 transition hover:bg-[#132743] disabled:opacity-60 dark:bg-[#C59B27] dark:text-[#0B192C] dark:hover:bg-[#D4AF37] sm:text-base"
          >
            {isActivating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-[#C59B27] dark:text-[#0B192C]" />
                <span>{copy.activatingBtn}</span>
              </>
            ) : (
              <>
                <span>{copy.activateBtn}</span>
                <ArrowRight className="h-5 w-5 text-[#C59B27] dark:text-[#0B192C]" />
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
