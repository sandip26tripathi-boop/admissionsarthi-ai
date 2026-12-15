"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileUp,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Category, DocumentItem, Language, StudentProfile } from "@/types/edupath";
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

  const isTfwEligible = form.annual_family_income_inr <= 800000;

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
          studentName: form.full_name,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { document: DocumentItem };
        onAddDocument(data.document);
        if (data.document.extracted_pcm_percent) {
          setForm((prev) => ({
            ...prev,
            pcm_percent: data.document.extracted_pcm_percent!,
          }));
        }
        if (data.document.extracted_income_inr) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onActivate(form);
  };

  const inputClass =
    "w-full min-h-[44px] rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#0B192C] transition focus:border-[#C59B27] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C59B27]/25 dark:border-slate-700 dark:bg-[#0B192C] dark:text-[#FAF8F5] dark:focus:border-[#C59B27]";

  return (
    <div className="space-y-8">
      {/* Luxury Hero Banner with Engineering Campus & Student Visuals */}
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

      {/* Compact One-Time Onboarding Form */}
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

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              isTfwEligible
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800"
                : "bg-[#F3EFE8] text-[#0B192C] dark:bg-[#0B192C] dark:text-[#FAF8F5]"
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-[#C59B27]" />
            {isTfwEligible ? copy.fields.tfwActive : copy.fields.standardFee}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.fullName}
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.phone}
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.state}
              </label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className={inputClass}
              >
                <option value="Madhya Pradesh">Madhya Pradesh</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Bihar">Bihar</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Delhi">Delhi</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.category}
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as Category })
                }
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.income}
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.annual_family_income_inr}
                onChange={(e) =>
                  setForm({
                    ...form,
                    annual_family_income_inr: Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.pcm}
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={100}
                required
                value={form.pcm_percent}
                onChange={(e) =>
                  setForm({ ...form, pcm_percent: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.jeeScore}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={form.jee_main_percentile}
                onChange={(e) =>
                  setForm({ ...form, jee_main_percentile: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.jeeRank}
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.jee_main_crl_rank}
                onChange={(e) =>
                  setForm({ ...form, jee_main_crl_rank: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.branch}
              </label>
              <select
                value={form.preferred_branches[0] ?? "CSE"}
                onChange={(e) =>
                  setForm({ ...form, preferred_branches: [e.target.value] })
                }
                className={inputClass}
              >
                {BRANCHES.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Budget + DigiLocker PDF Upload Row */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-4 dark:border-slate-700 dark:bg-[#0B192C]/70 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label className="mb-1.5 block text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
                {copy.fields.budget}: ₹{form.max_annual_budget_inr.toLocaleString("en-IN")}
              </label>
              <input
                type="range"
                min={25000}
                max={400000}
                step={5000}
                value={form.max_annual_budget_inr}
                onChange={(e) =>
                  setForm({ ...form, max_annual_budget_inr: Number(e.target.value) })
                }
                className="mt-3 w-full accent-[#C59B27]"
              />
            </div>

            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                    <option value="income_cert">Income Certificate</option>
                    <option value="caste_cert">Caste / EWS Cert</option>
                    <option value="domicile_cert">Domicile Cert</option>
                    <option value="jee_scorecard">JEE Scorecard</option>
                  </select>

                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#C59B27] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B192C] transition hover:bg-[#F3EFE8] dark:bg-[#132743] dark:text-[#FAF8F5] dark:hover:bg-[#1E3A5F]">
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
          </div>

          <div className="pt-2">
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
          </div>
        </form>
      </section>
    </div>
  );
}
