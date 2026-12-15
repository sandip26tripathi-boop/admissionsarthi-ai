"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileUp,
  Link2,
  Loader2,
  ShieldAlert,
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
  isSubmitting: boolean;
  onAddDocument: (doc: DocumentItem) => void;
  onSubmitForVerification: (updatedProfile: StudentProfile) => Promise<void>;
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
  { code: "CSE", label: "CSE" },
  { code: "AI_ML", label: "AI & Machine Learning" },
  { code: "DS", label: "Data Science" },
  { code: "IT", label: "IT" },
  { code: "ECE", label: "ECE" },
  { code: "EE", label: "Electrical" },
  { code: "ME", label: "Mechanical" },
  { code: "CE", label: "Civil" },
];

export function OnboardingSection({
  lang,
  profile,
  documents,
  isSubmitting,
  onAddDocument,
  onSubmitForVerification,
}: OnboardingSectionProps) {
  const copy = t(lang);
  const [form, setForm] = useState<StudentProfile>(profile);
  const [docType, setDocType] = useState<DocumentItem["doc_type"]>("marksheet_12");
  const [isParsing, setIsParsing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const toggleBranch = (code: string) => {
    setForm((prev) => {
      const exists = prev.preferred_branches.includes(code);
      return {
        ...prev,
        preferred_branches: exists
          ? prev.preferred_branches.filter((b) => b !== code)
          : [...prev.preferred_branches, code],
      };
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setIsParsing(true);
    try {
      for (const file of files) {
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
      }
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  };

  const handleAuthorizeDigiLocker = () => {
    setForm((prev) => ({ ...prev, digilocker_fetched: true }));
    onAddDocument({
      id: `dl-oauth-${Date.now()}`,
      doc_type: "marksheet_12",
      source: "digilocker_oauth",
      file_name: "DigiLocker_Verified_Bundle.pdf",
      extracted_name: form.full_name || "Verified Student",
      name_matched: true,
      expiry_date: "2027-03-31",
      is_expired: false,
      verification_status: "verified",
      extracted_summary_en: "DigiLocker OAuth Linked: Marksheets, Domicile & Income",
      extracted_summary_hi: "DigiLocker से लिंक: अंकसूची, निवास व आय प्रमाणपत्र",
    });
  };

  const getValidationError = (): string | null => {
    const coreMissing =
      !form.full_name.trim() ||
      !form.dob ||
      !form.gender ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.state ||
      !form.category ||
      form.annual_family_income_inr === null ||
      form.preferred_branches.length === 0 ||
      form.max_annual_budget_inr === null;

    const academicMissing =
      (form.class_12_status === "passed" && form.pcm_percent === null) ||
      (form.class_12_status === "appearing" &&
        (form.class_10_percent === null ||
          form.class_12_expected_percent === null)) ||
      (form.jee_status === "declared" &&
        (form.jee_main_percentile === null || form.jee_main_crl_rank === null));

    if (coreMissing || academicMissing) {
      return copy.validationErrors.missingFields;
    }

    if (documents.length === 0 && !form.digilocker_fetched) {
      return copy.validationErrors.missingDocs;
    }

    if (!form.dpdp_consent) {
      return copy.validationErrors.missingConsent;
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = getValidationError();
    if (err) {
      setValidationError(err);
      window.scrollTo({ top: 320, behavior: "smooth" });
      return;
    }
    setValidationError(null);
    await onSubmitForVerification(form);
  };

  const inputClass =
    "w-full min-h-[50px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7]/65 px-4 py-2.5 text-base text-[#2C1810] placeholder:text-[#2C1810]/45 transition focus:border-[#B47B2B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#B47B2B]/25 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7] dark:placeholder:text-[#F6F1E7]/40";

  const labelClass =
    "mb-2 block text-[15px] sm:text-base font-semibold text-[#2C1810] dark:text-[#F6F1E7]";

  const requiredStar = <span className="text-rose-600"> *</span>;

  return (
    <div className="space-y-8">
      {/* Executive Espresso & Bronze Hero Banner */}
      <section className="overflow-hidden rounded-3xl border border-[#B47B2B]/35 bg-[#2C1810] text-[#FFFDF9] shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#B47B2B]/50 bg-[#B47B2B]/20 px-4 py-1.5 text-sm font-semibold text-[#D4A359]">
              <Sparkles className="h-4 w-4" />
              {copy.heroBadge}
            </span>

            <h1 className="mt-5 text-[32px] font-bold leading-tight tracking-tight text-[#FFFDF9] sm:text-[42px]">
              {copy.heroTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F6F1E7]/90 sm:text-lg">
              {copy.heroTagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 p-4 lg:col-span-5">
            <CampusImage
              src={HERO_CAMPUS_IMAGE}
              alt="Premier Indian Engineering Campus"
              className="h-52 rounded-2xl sm:h-64 lg:h-full"
            />
            <CampusImage
              src={HERO_STUDENT_IMAGE}
              alt="Indian Engineering Students on Campus"
              className="h-52 rounded-2xl sm:h-64 lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Balanced Full-Width 2-Column Split (68% Form Left + 32% Executive Trust Right) */}
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-md dark:border-[#3A251B] dark:bg-[#221611] sm:p-8 lg:col-span-8">
          <div className="mb-6 border-b border-[#E5D9C5] pb-5 dark:border-[#3A251B]">
            <h2 className="text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[28px]">
              {copy.formTitle}
            </h2>
            <p className="mt-1.5 text-base text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
              {copy.formSubtitle}
            </p>
          </div>

          {validationError && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-base font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

              <div className="sm:col-span-2">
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

            {/* Multi-Select Preferred Engineering Branches (Mandatory Min 1) */}
            <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/70 p-5 dark:border-[#3A251B] dark:bg-[#140D0A]/70">
              <label className={labelClass}>
                {copy.fields.branches}
                {requiredStar}
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {BRANCHES.map((branch) => {
                  const selected = form.preferred_branches.includes(branch.code);
                  return (
                    <button
                      key={branch.code}
                      type="button"
                      onClick={() => toggleBranch(branch.code)}
                      className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                        selected
                          ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                          : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
                      }`}
                    >
                      {selected && <Check className="h-4 w-4 shrink-0 text-[#D4A359] dark:text-[#140D0A]" />}
                      <span>{branch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Class 12th Conditional Section */}
            <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/70 p-5 dark:border-[#3A251B] dark:bg-[#140D0A]/70">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    {copy.fields.class12Status}
                    {requiredStar}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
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
                        className={`min-h-[50px] rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                          form.class_12_status === val
                            ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                            : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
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
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  </div>
                )}
              </div>
            </div>

            {/* JEE Status + Preferred Region Conditional Section */}
            <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/70 p-5 dark:border-[#3A251B] dark:bg-[#140D0A]/70">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    {copy.fields.jeeStatus}
                    {requiredStar}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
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
                        className={`min-h-[50px] rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                          form.jee_status === val
                            ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                            : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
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
                  <div className="grid grid-cols-2 gap-2.5">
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
                        className={`min-h-[50px] rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                          form.preferred_region === val
                            ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                            : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {form.jee_status === "declared" ? (
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-base font-semibold text-[#2C1810] dark:text-[#F6F1E7]">
                    <input
                      type="checkbox"
                      checked={form.targeting_jee_advanced}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          targeting_jee_advanced: e.target.checked,
                        })
                      }
                      className="h-5 w-5 rounded accent-[#B47B2B]"
                    />
                    <span>{copy.fields.targetingAdv}</span>
                  </label>
                </div>
              ) : (
                <p className="mt-4 rounded-xl border border-[#B47B2B]/40 bg-[#FFFDF9] px-4 py-3 text-[15px] leading-relaxed text-[#2C1810]/85 dark:bg-[#221611] dark:text-[#F6F1E7]/85">
                  {copy.fields.awaitedNotice}
                </p>
              )}
            </div>

            {/* Mandatory Document Vault (Dual Options + No-Aadhaar Notice) */}
            <div className="space-y-4 rounded-2xl border border-dashed border-[#B47B2B]/80 bg-[#F6F1E7]/55 p-5 dark:bg-[#140D0A]/55">
              <div>
                <span className="text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                  {copy.fields.vaultTitle}
                  {requiredStar}
                </span>

                <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[15px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{copy.fields.noAadhaarNotice}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {/* Option A: Manual Multi-File PDF Upload */}
                <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] p-3.5 dark:border-[#3A251B] dark:bg-[#221611]">
                  <select
                    value={docType}
                    onChange={(e) =>
                      setDocType(e.target.value as DocumentItem["doc_type"])
                    }
                    className="min-h-[44px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 text-[15px] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                  >
                    <option value="marksheet_12">12th Marksheet</option>
                    <option value="marksheet_10">10th Marksheet</option>
                    <option value="domicile_cert">Domicile Certificate</option>
                    <option value="income_cert">Income Certificate</option>
                    <option value="caste_cert">Caste / EWS Certificate</option>
                    <option value="jee_scorecard">JEE Scorecard</option>
                  </select>

                  <label className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2C1810] px-4 py-2 text-[15px] font-semibold text-[#FFFDF9] transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]">
                    {isParsing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileUp className="h-4 w-4 text-[#D4A359] dark:text-[#140D0A]" />
                    )}
                    <span>
                      {isParsing ? copy.fields.parsingPdf : copy.fields.choosePdf}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,image/png,image/jpeg"
                      onChange={handleFileUpload}
                      disabled={isParsing}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Option B: Authorize / Fetch via DigiLocker */}
                <button
                  type="button"
                  onClick={handleAuthorizeDigiLocker}
                  className={`flex min-h-[72px] items-center justify-center gap-2.5 rounded-xl border px-4 py-3 text-[15px] font-bold transition ${
                    form.digilocker_fetched
                      ? "border-[#1E6B52] bg-[#1E6B52]/10 text-[#1E6B52] dark:text-emerald-300"
                      : "border-[#B47B2B] bg-[#FFFDF9] text-[#2C1810] hover:bg-[#F6F1E7] dark:bg-[#221611] dark:text-[#FFFDF9]"
                  }`}
                >
                  {form.digilocker_fetched ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E6B52]" />
                      <span>{copy.fields.digilockerFetchedBadge}</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-5 w-5 shrink-0 text-[#B47B2B]" />
                      <span>{copy.fields.fetchDigilockerBtn}</span>
                    </>
                  )}
                </button>
              </div>

              {documents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {documents.map((doc) => {
                    const ok = doc.verification_status === "verified";
                    return (
                      <span
                        key={doc.id}
                        className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium ${
                          ok
                            ? "bg-[#1E6B52]/10 text-[#1E6B52] ring-1 ring-[#1E6B52]/30 dark:text-emerald-300"
                            : "bg-rose-50 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {ok ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                        <span>{doc.file_name}</span>
                        <span>•</span>
                        <span>
                          {doc.name_matched
                            ? copy.fields.nameMatched
                            : copy.fields.nameMismatch}
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mandatory Parent / Student Legal Consent (DPDP Act 2023) */}
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/80 p-4 dark:border-[#3A251B] dark:bg-[#140D0A]/80">
              <input
                type="checkbox"
                checked={form.dpdp_consent}
                onChange={(e) =>
                  setForm({ ...form, dpdp_consent: e.target.checked })
                }
                className="mt-1 h-5 w-5 shrink-0 rounded accent-[#1E6B52]"
              />
              <span className="text-[15px] leading-relaxed text-[#2C1810] dark:text-[#F6F1E7]">
                {copy.fields.dpdpConsentLabel}
                {requiredStar}
              </span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#2C1810] px-6 py-3.5 text-base font-bold text-[#FFFDF9] shadow-lg ring-1 ring-[#B47B2B]/60 transition hover:bg-[#3E2318] disabled:opacity-60 dark:bg-[#B47B2B] dark:text-[#140D0A] dark:hover:bg-[#D4A359] sm:text-lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#B47B2B] dark:text-[#140D0A]" />
                  <span>{copy.submittingBtn}</span>
                </>
              ) : (
                <>
                  <span>{copy.submitBtn}</span>
                  <ArrowRight className="h-5 w-5 text-[#B47B2B] dark:text-[#140D0A]" />
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right: 32% (4 cols) Institutional Trust & Direct Admission Assurance Panel */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
          <div className="overflow-hidden rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] shadow-md dark:border-[#3A251B] dark:bg-[#221611]">
            <CampusImage
              src={HERO_CAMPUS_IMAGE}
              alt="Verified Engineering Institutions"
              className="h-48 w-full"
            />
            <div className="p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52]/10 px-3 py-1 text-sm font-semibold text-[#1E6B52] dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {copy.trustCard.badge}
              </span>

              <h3 className="mt-4 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {copy.trustCard.title}
              </h3>

              <ul className="mt-4 space-y-3">
                {copy.trustCard.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 text-[15px] leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85"
                  >
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#1E6B52]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-5 border-t border-[#E5D9C5] pt-4 text-sm text-[#2C1810]/70 dark:border-[#3A251B] dark:text-[#F6F1E7]/70">
                {copy.trustCard.sourceNote}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
