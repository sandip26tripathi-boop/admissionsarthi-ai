"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileUp,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { DocumentItem, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { pickLang } from "@/lib/lang-utils";

interface DocumentVaultProps {
  lang: Language;
  studentName: string;
  documents: DocumentItem[];
  onAddDocument: (doc: DocumentItem) => void;
  onSyncExtractedToProfile: (pcm?: number, income?: number) => void;
}

const DOC_TYPES: {
  value: DocumentItem["doc_type"];
  en: string;
  hi: string;
  bho: string;
}[] = [
  {
    value: "marksheet_10",
    en: "10th Marksheet",
    hi: "10वीं की अंकसूची",
    bho: "10वीं के मार्कशीट",
  },
  {
    value: "marksheet_12",
    en: "12th Marksheet / Admit Card",
    hi: "12वीं अंकसूची / प्रवेश पत्र",
    bho: "12वीं मार्कशीट / एडमिट कार्ड",
  },
  {
    value: "jee_scorecard",
    en: "JEE Main Scorecard",
    hi: "JEE Main स्कोरकार्ड",
    bho: "JEE Main स्कोरकार्ड",
  },
  {
    value: "income_cert",
    en: "Income Certificate",
    hi: "आय प्रमाण पत्र",
    bho: "आय प्रमाण पत्र",
  },
  {
    value: "caste_cert",
    en: "Caste / EWS Certificate",
    hi: "जाति / EWS प्रमाण पत्र",
    bho: "जाति / EWS प्रमाण पत्र",
  },
  {
    value: "domicile_cert",
    en: "State Domicile Certificate",
    hi: "मूल निवास प्रमाण पत्र",
    bho: "निवास प्रमाण पत्र",
  },
];

export function DocumentVault({
  lang,
  studentName,
  documents,
  onAddDocument,
  onSyncExtractedToProfile,
}: DocumentVaultProps) {
  const copy = t(lang).vault;
  const [docType, setDocType] = useState<DocumentItem["doc_type"]>("marksheet_12");
  const [source, setSource] = useState<DocumentItem["source"]>("digilocker_pdf");
  const [isParsing, setIsParsing] = useState(false);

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
          source,
          studentName,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { document: DocumentItem };
        onAddDocument(data.document);
      }
    } finally {
      setIsParsing(false);
      e.target.value = "";
    }
  };

  const hasSyncableData = documents.some(
    (d) => d.extracted_pcm_percent || d.extracted_income_inr
  );

  const handleSync = () => {
    const pcmDoc = documents.find((d) => d.extracted_pcm_percent);
    const incDoc = documents.find((d) => d.extracted_income_inr);
    onSyncExtractedToProfile(
      pcmDoc?.extracted_pcm_percent,
      incDoc?.extracted_income_inr
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {copy.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {copy.subtitle}
            </p>
          </div>

          {hasSyncableData && (
            <button
              type="button"
              onClick={handleSync}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{copy.syncMarksBtn}</span>
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 p-4 dark:border-blue-800 dark:bg-blue-950/30 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.docTypeLabel}
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentItem["doc_type"])}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {pickLang(lang, dt.en, dt.hi, dt.bho)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.sourceLabel}
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as DocumentItem["source"])}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="digilocker_pdf">{copy.digilocker}</option>
              <option value="manual_upload">{copy.manual}</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">
              {isParsing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileUp className="h-4 w-4" />
              )}
              <span>{isParsing ? copy.parsing : copy.chooseFile}</span>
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
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => {
          const isOk = doc.verification_status === "verified";
          return (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="line-clamp-1 text-sm font-bold text-slate-900 dark:text-white">
                      {doc.file_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {doc.source === "digilocker_pdf" ? copy.digilocker : copy.manual}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isOk
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {isOk ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {isOk ? copy.statusVerified : copy.statusAlert}
                </span>
              </div>

              <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                {pickLang(
                  lang,
                  doc.extracted_summary_en,
                  doc.extracted_summary_hi,
                  doc.extracted_summary_bho
                )}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    doc.name_matched
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {doc.name_matched ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {copy.nameMatch}: {doc.name_matched ? copy.matched : copy.mismatch}
                </span>

                <span className="text-slate-600 dark:text-slate-300">
                  {copy.validity}:{" "}
                  <strong
                    className={
                      doc.is_expired
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-700 dark:text-emerald-400"
                    }
                  >
                    {doc.is_expired ? copy.expired : copy.valid}
                  </strong>
                  {doc.expiry_date ? ` (${doc.expiry_date})` : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
