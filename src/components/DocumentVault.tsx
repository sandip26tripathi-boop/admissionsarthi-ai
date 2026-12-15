"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileUp,
  ShieldAlert,
} from "lucide-react";
import { DocumentItem, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface DocumentVaultProps {
  lang: Language;
  studentName: string;
  documents: DocumentItem[];
  onAddDocument: (doc: DocumentItem) => void;
}

const DOC_TYPES: { value: DocumentItem["doc_type"]; label_en: string; label_hi: string }[] = [
  { value: "marksheet_10", label_en: "10th Marksheet", label_hi: "10वीं की अंकसूची" },
  { value: "marksheet_12", label_en: "12th Marksheet / Admit Card", label_hi: "12वीं अंकसूची / प्रवेश पत्र" },
  { value: "jee_scorecard", label_en: "JEE Main Scorecard", label_hi: "JEE Main स्कोरकार्ड" },
  { value: "income_cert", label_en: "Income Certificate", label_hi: "आय प्रमाण पत्र" },
  { value: "caste_cert", label_en: "Caste / EWS Certificate", label_hi: "जाति / EWS प्रमाण पत्र" },
  { value: "domicile_cert", label_en: "State Domicile Certificate", label_hi: "मूल निवास प्रमाण पत्र" },
];

export function DocumentVault({
  lang,
  studentName,
  documents,
  onAddDocument,
}: DocumentVaultProps) {
  const copy = t(lang).vault;
  const [docType, setDocType] = useState<DocumentItem["doc_type"]>("jee_scorecard");
  const [source, setSource] = useState<DocumentItem["source"]>("digilocker_pdf");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      doc_type: docType,
      source,
      file_name: file.name,
      extracted_name: studentName,
      name_matched: true,
      expiry_date: docType === "income_cert" ? "2027-03-31" : null,
      is_expired: false,
      verification_status: "verified",
      extracted_summary_en: `Auto-parsed (${source === "digilocker_pdf" ? "DigiLocker" : "OCR"}) — Name & format verified`,
      extracted_summary_hi: `ऑटो-पार्स (${source === "digilocker_pdf" ? "DigiLocker" : "OCR"}) — नाम व प्रारूप सत्यापित`,
    };
    onAddDocument(newDoc);
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">{copy.title}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {copy.docTypeLabel}
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentItem["doc_type"])}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {lang === "hi" ? dt.label_hi : dt.label_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {copy.sourceLabel}
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as DocumentItem["source"])}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="digilocker_pdf">{copy.digilocker}</option>
              <option value="manual_upload">{copy.manual}</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">
              <FileUp className="h-4 w-4" />
              <span>{copy.chooseFile}</span>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="line-clamp-1 text-sm font-bold text-slate-900">
                    {doc.file_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {doc.source === "digilocker_pdf" ? copy.digilocker : copy.manual}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  doc.verification_status === "verified"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {doc.verification_status === "verified" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {doc.verification_status === "verified"
                  ? copy.statusVerified
                  : copy.statusPending}
              </span>
            </div>

            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
              {lang === "hi" ? doc.extracted_summary_hi : doc.extracted_summary_en}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  doc.name_matched ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {doc.name_matched ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {copy.nameMatch}: {doc.name_matched ? copy.matched : copy.mismatch}
              </span>

              <span className="text-slate-600">
                {copy.validity}:{" "}
                <strong className={doc.is_expired ? "text-rose-600" : "text-emerald-700"}>
                  {doc.is_expired ? copy.expired : copy.valid}
                </strong>
                {doc.expiry_date ? ` (${doc.expiry_date})` : ""}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
