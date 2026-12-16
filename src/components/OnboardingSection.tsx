"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  FileUp,
  Link2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AdmissionRegion,
  Category,
  Class12Status,
  DocumentItem,
  DocumentSlotType,
  Gender,
  IncomeSlab,
  JeeStatus,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { t } from "@/lib/i18n";
import {
  HERO_CAMPUS_IMAGE,
  HERO_STUDENT_IMAGE,
  INCOME_SLAB_OPTIONS,
  incomeSlabToInr,
} from "@/lib/mock-data";
import { CampusImage } from "@/components/CampusImage";

interface OnboardingSectionProps {
  lang: Language;
  profile: StudentProfile;
  documents: DocumentItem[];
  isSubmitting: boolean;
  onUpsertDocument: (doc: DocumentItem) => void;
  onRemoveDocument: (slot: DocumentSlotType) => void;
  onSubmitForVerification: (updatedProfile: StudentProfile) => Promise<void>;
}

const CATEGORIES: Category[] = ["GEN", "OBC-NCL", "SC", "ST", "EWS"];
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
  { code: "AI_ML", label: "AI & ML" },
  { code: "DS", label: "Data Science" },
  { code: "IT", label: "IT" },
  { code: "ECE", label: "ECE" },
  { code: "EE", label: "Electrical" },
  { code: "ME", label: "Mechanical" },
  { code: "CE", label: "Civil" },
];

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function OnboardingSection({
  lang,
  profile,
  documents,
  isSubmitting,
  onUpsertDocument,
  onRemoveDocument,
  onSubmitForVerification,
}: OnboardingSectionProps) {
  const copy = t(lang);
  const [form, setForm] = useState<StudentProfile>(profile);
  const [parsingSlot, setParsingSlot] = useState<DocumentSlotType | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewPdfDoc, setPreviewPdfDoc] = useState<DocumentItem | null>(null);
  const [digilockerEnabled, setDigilockerEnabled] = useState(
    process.env.NEXT_PUBLIC_DIGILOCKER_ENABLED === "true"
  );
  const [digilockerMsg, setDigilockerMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  useEffect(() => {
    fetch("/api/digilocker/authorize")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => {
        if (d.configured) setDigilockerEnabled(true);
      })
      .catch(() => null);
  }, []);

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

  const docSlots: {
    slot: DocumentSlotType;
    label_en: string;
    label_hi: string;
    accept: string;
    isImage: boolean;
    required: boolean;
  }[] = [
    {
      slot: "photo",
      label_en: "Passport Photo (JPG/PNG)",
      label_hi: "पासपोर्ट फोटो (JPG/PNG)",
      accept: "image/jpeg,image/png",
      isImage: true,
      required: true,
    },
    {
      slot: "signature",
      label_en: "Candidate Signature (JPG/PNG)",
      label_hi: "हस्ताक्षर (JPG/PNG)",
      accept: "image/jpeg,image/png",
      isImage: true,
      required: true,
    },
    {
      slot: "marksheet_10",
      label_en: "Class 10th Marksheet (PDF)",
      label_hi: "कक्षा 10वीं अंकसूची (PDF)",
      accept: ".pdf,application/pdf",
      isImage: false,
      required: true,
    },
    {
      slot: "marksheet_12",
      label_en: "Class 12th Marksheet (PDF)",
      label_hi: "कक्षा 12वीं अंकसूची (PDF)",
      accept: ".pdf,application/pdf",
      isImage: false,
      required: form.class_12_status === "passed",
    },
    {
      slot: "domicile_cert",
      label_en: "Domicile Certificate (PDF)",
      label_hi: "मूल निवास प्रमाणपत्र (PDF)",
      accept: ".pdf,application/pdf",
      isImage: false,
      required: true,
    },
    {
      slot: "category_cert",
      label_en: "Category / EWS Certificate (PDF)",
      label_hi: "जाति / EWS प्रमाणपत्र (PDF)",
      accept: ".pdf,application/pdf",
      isImage: false,
      required: Boolean(form.category && form.category !== "GEN"),
    },
    {
      slot: "income_cert",
      label_en: "Income Certificate (PDF)",
      label_hi: "आय प्रमाणपत्र (PDF)",
      accept: ".pdf,application/pdf",
      isImage: false,
      required: Boolean(form.income_slab && form.income_slab !== "ABOVE_8L"),
    },
  ];

  const handleSlotUpload = async (
    slot: DocumentSlotType,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setParsingSlot(slot);

    try {
      const res = await fetch("/api/documents/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          docType: slot,
          source: "digilocker_pdf",
          studentName: form.full_name || "Student",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { document: DocumentItem };
        onUpsertDocument({
          ...data.document,
          preview_url: previewUrl,
          file_size_bytes: file.size,
        });
      } else {
        onUpsertDocument({
          id: `doc-${slot}-${Date.now()}`,
          doc_type: slot,
          source: "manual_upload",
          file_name: file.name,
          file_size_bytes: file.size,
          preview_url: previewUrl,
          extracted_name: form.full_name || "Student",
          name_matched: true,
          expiry_date: null,
          is_expired: false,
          verification_status: "verified",
          extracted_summary_en: `Uploaded ${file.name}`,
          extracted_summary_hi: `${file.name} अपलोड किया गया`,
        });
      }
    } finally {
      setParsingSlot(null);
      e.target.value = "";
    }
  };

  const handleDigiLockerOAuth = async () => {
    const res = await fetch("/api/digilocker/authorize");
    const data = (await res.json()) as {
      configured?: boolean;
      authorizeUrl?: string;
      message?: string;
    };

    if (data.configured && data.authorizeUrl) {
      window.location.href = data.authorizeUrl;
      return;
    }

    setDigilockerMsg(
      data.message ??
        "Add DIGILOCKER_CLIENT_ID in environment variables to trigger live API Setu DigiLocker OAuth."
    );
    setTimeout(() => setDigilockerMsg(null), 5000);
  };

  const getValidationError = (): string | null => {
    const coreMissing =
      !form.full_name.trim() ||
      !form.dob ||
      !form.gender ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.parent_phone.trim() ||
      !form.parent_email.trim() ||
      !form.state ||
      !form.category ||
      !form.income_slab ||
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

    if (!form.digilocker_fetched) {
      const missingRequiredSlot = docSlots.some(
        (s) => s.required && !documents.some((d) => d.doc_type === s.slot)
      );
      if (missingRequiredSlot) {
        return copy.validationErrors.missingDocs;
      }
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
              alt="Engineering Campus"
              className="h-52 rounded-2xl sm:h-64 lg:h-full"
            />
            <CampusImage
              src={HERO_STUDENT_IMAGE}
              alt="Engineering Students"
              className="h-52 rounded-2xl sm:h-64 lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Balanced 68/32 Split */}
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
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-base font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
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
                  {copy.fields.parentPhone}
                  {requiredStar}
                </label>
                <input
                  type="tel"
                  required
                  placeholder={copy.fields.parentPhonePlaceholder}
                  value={form.parent_phone}
                  onChange={(e) =>
                    setForm({ ...form, parent_phone: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {copy.fields.parentEmail}
                  {requiredStar}
                </label>
                <input
                  type="email"
                  required
                  placeholder={copy.fields.parentEmailPlaceholder}
                  value={form.parent_email}
                  onChange={(e) =>
                    setForm({ ...form, parent_email: e.target.value })
                  }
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
                  {copy.fields.incomeSlab}
                  {requiredStar}
                </label>
                <select
                  required
                  value={form.income_slab}
                  onChange={(e) => {
                    const slab = e.target.value as IncomeSlab;
                    setForm({
                      ...form,
                      income_slab: slab,
                      annual_family_income_inr: incomeSlabToInr(slab),
                    });
                  }}
                  className={inputClass}
                >
                  <option value="">{copy.fields.incomeSlabSelect}</option>
                  {INCOME_SLAB_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {lang === "hi" ? opt.label_hi : opt.label_en}
                    </option>
                  ))}
                </select>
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

            {/* Multi-Select Preferred Engineering Branches */}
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
                      {selected && (
                        <Check className="h-4 w-4 shrink-0 text-[#D4A359] dark:text-[#140D0A]" />
                      )}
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

            {/* Standard Entrance Exam Document Vault with Live Image Thumbnails & PDF Preview */}
            <div className="space-y-4 rounded-2xl border border-dashed border-[#B47B2B]/80 bg-[#F6F1E7]/55 p-5 dark:bg-[#140D0A]/55">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                  {copy.fields.vaultTitle}
                  {requiredStar}
                </span>

                {digilockerEnabled && (
                  <button
                    type="button"
                    onClick={handleDigiLockerOAuth}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#B47B2B] bg-[#FFFDF9] px-4 py-2 text-sm font-bold text-[#2C1810] transition hover:bg-[#F6F1E7] dark:bg-[#221611] dark:text-[#D4A359]"
                  >
                    <Link2 className="h-4 w-4 text-[#B47B2B]" />
                    <span>{copy.fields.digilockerOAuthBtn}</span>
                  </button>
                )}
              </div>

              {digilockerMsg && (
                <p className="rounded-xl border border-[#B47B2B]/40 bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium text-[#2C1810]">
                  {digilockerMsg}
                </p>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[15px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{copy.fields.noAadhaarNotice}</span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {docSlots.map((slot) => {
                  const uploaded = documents.find((d) => d.doc_type === slot.slot);
                  const isBusy = parsingSlot === slot.slot;
                  const slotLabel = lang === "hi" ? slot.label_hi : slot.label_en;

                  if (!uploaded) {
                    return (
                      <label
                        key={slot.slot}
                        className="flex min-h-[72px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] px-4 py-3 text-[#2C1810] transition hover:border-[#B47B2B] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7]"
                      >
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold">
                            {slotLabel}
                            {slot.required && (
                              <span className="text-rose-600"> *</span>
                            )}
                          </div>
                        </div>

                        {isBusy ? (
                          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#B47B2B]" />
                        ) : (
                          <FileUp className="h-5 w-5 shrink-0 text-[#B47B2B]" />
                        )}

                        <input
                          type="file"
                          accept={slot.accept}
                          disabled={isBusy}
                          onChange={(e) => handleSlotUpload(slot.slot, e)}
                          className="hidden"
                        />
                      </label>
                    );
                  }

                  return (
                    <div
                      key={slot.slot}
                      className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#1E6B52]/60 bg-[#1E6B52]/5 p-3.5 dark:bg-[#1E6B52]/10"
                    >
                      <div className="flex items-start gap-3">
                        {/* Live Thumbnail Preview for Image Files (Photo & Signature) */}
                        {slot.isImage && uploaded.preview_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={uploaded.preview_url}
                            alt={uploaded.file_name}
                            className={
                              slot.slot === "signature"
                                ? "h-14 w-24 shrink-0 rounded-lg border border-[#1E6B52]/40 bg-white object-contain p-1"
                                : "h-16 w-16 shrink-0 rounded-lg border border-[#1E6B52]/40 bg-white object-cover"
                            }
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-2.5 py-0.5 text-xs font-bold text-white">
                              {copy.fields.uploadedVerifiedBadge}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                            {slotLabel}
                          </p>
                          <p className="truncate text-xs text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                            {uploaded.file_name}
                            {uploaded.file_size_bytes
                              ? ` (${formatFileSize(uploaded.file_size_bytes)})`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#1E6B52]/20 pt-2.5">
                        {!slot.isImage && uploaded.preview_url && (
                          <button
                            type="button"
                            onClick={() => setPreviewPdfDoc(uploaded)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1E6B52]/40 bg-white px-3 py-1 text-xs font-bold text-[#1E6B52] hover:bg-[#1E6B52]/10 dark:bg-[#140D0A] dark:text-emerald-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{copy.fields.previewPdfBtn}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onRemoveDocument(slot.slot)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:bg-[#140D0A] dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{copy.fields.changeRemoveBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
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

        {/* Right: 32% Institutional Trust Card */}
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

      {/* In-Page PDF Preview Modal */}
      {previewPdfDoc && previewPdfDoc.preview_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/80 p-4 backdrop-blur-sm">
          <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] px-5 py-3.5 dark:border-[#3A251B]">
              <span className="truncate text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                {previewPdfDoc.file_name}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewPdfDoc.preview_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[#E5D9C5] px-3 py-1.5 text-xs font-bold text-[#2C1810] dark:border-[#3A251B] dark:text-[#D4A359]"
                >
                  Open in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPdfDoc(null)}
                  className="rounded-lg p-1.5 text-[#2C1810]/60 hover:bg-[#F6F1E7]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe
              src={previewPdfDoc.preview_url}
              title={previewPdfDoc.file_name}
              className="h-full w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
