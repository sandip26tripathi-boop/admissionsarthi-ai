"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImageDown,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { DocumentItem, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface PortalAutoFillModalProps {
  lang: Language;
  portalTitle: string;
  officialUrl: string;
  student: StudentProfile;
  documents?: DocumentItem[];
  onClose: () => void;
}

export function PortalAutoFillModal({
  lang,
  portalTitle,
  officialUrl,
  student,
  documents = [],
  onClose,
}: PortalAutoFillModalProps) {
  const copy = t(lang).examDesk;
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const bookmarkRef = useRef<HTMLAnchorElement | null>(null);

  const photoDoc = documents.find((d) => d.doc_type === "photo");
  const sigDoc = documents.find((d) => d.doc_type === "signature");

  const preFilledRows: [string, string][] = [
    ["Candidate Name", student.full_name],
    ["Date of Birth", student.dob],
    ["Gender", student.gender],
    ["Student Mobile", student.phone],
    ["Student Email", student.email],
    ["Parent Mobile", student.parent_phone],
    ["Parent Email", student.parent_email],
    ["Domicile State", student.state],
    ["Category", student.category],
    [
      "Class 12th / PCM %",
      student.class_12_status === "passed"
        ? `Passed (${student.pcm_percent ?? 0}% PCM)`
        : `Appearing (10th: ${student.class_10_percent ?? 0}%, Exp: ${
            student.class_12_expected_percent ?? 0
          }%)`,
    ],
    ["Preferred Branches", student.preferred_branches.join(", ")],
  ];

  const bookmarkletScript = useMemo(() => {
    const pcmVal =
      student.class_12_status === "passed"
        ? String(student.pcm_percent ?? "")
        : String(student.class_12_expected_percent ?? "");
    const payload = JSON.stringify({
      name: student.full_name,
      dob: student.dob,
      gender: student.gender,
      mobile: student.phone,
      email: student.email,
      parentMobile: student.parent_phone,
      parentEmail: student.parent_email,
      state: student.state,
      district: student.district || student.state,
      category: student.category,
      tenth: student.class_10_percent ? String(student.class_10_percent) : "",
      pcm: pcmVal,
      jeePct: student.jee_main_percentile ? String(student.jee_main_percentile) : "",
    });
    return `javascript:(function(){var d=${payload};var n=0;var rules=[[/name|candidate|applicant|student/i,d.name],[/dob|birth/i,d.dob],[/mobile|phone|whatsapp|contact/i,d.mobile],[/parent.*mail|guardian.*mail/i,d.parentEmail],[/email|mail/i,d.email],[/parent.*phone|father.*mob|guardian.*mob/i,d.parentMobile],[/district|city|town|address/i,d.district],[/state|domicile/i,d.state],[/category|caste/i,d.category],[/gender|sex/i,d.gender],[/10th|ssc|matric/i,d.tenth],[/12th|pcm|hsc|twelfth/i,d.pcm],[/percentile|jee/i,d.jeePct]];document.querySelectorAll('input,select,textarea').forEach(function(el){if(el.disabled||el.readOnly||el.type==='hidden'||el.type==='file')return;var key=(el.name||'')+' '+(el.id||'')+' '+(el.placeholder||'')+' '+((el.labels&&el.labels[0])?el.labels[0].innerText:'');for(var i=0;i<rules.length;i++){if(rules[i][0].test(key)&&rules[i][1]){el.value=rules[i][1];el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));n++;break;}}});alert('AdmissionSarthi Smart Auto-Fill populated '+n+' field(s)! Verify all entries before submitting.');})();`;
  }, [student]);

  useEffect(() => {
    if (bookmarkRef.current) {
      bookmarkRef.current.setAttribute("href", bookmarkletScript);
    }
  }, [bookmarkletScript]);

  const handleCopyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleDownloadFormKit = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>AdmissionSarthi Pre-Filled Form Kit</title><style>body{font-family:Arial,sans-serif;background:#F6F1E7;color:#2C1810;padding:24px}h1{color:#2C1810;border-bottom:2px solid #B47B2B;padding-bottom:8px}table{width:100%;border-collapse:collapse;background:#FFFDF9}td{padding:10px;border:1px solid #E5D9C5}td:first-child{font-weight:bold;width:36%}</style></head><body><h1>AdmissionSarthi AI — Pre-Filled Form Kit</h1><p><strong>Target Portal:</strong> ${portalTitle} (<a href="${officialUrl}">${officialUrl}</a>)</p><table>${preFilledRows
      .map(([k, v]) => `<tr><td>${k}</td><td>${v || "-"}</td></tr>`)
      .join("")}</table></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PreFilled_Form_Kit_${(student.full_name || "Student").replace(/\s+/g, "_")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExamReadyMedia = () => {
    [photoDoc, sigDoc].forEach((docItem) => {
      const href = docItem?.optimized_preview_url || docItem?.preview_url;
      if (!href || !docItem) return;
      const a = document.createElement("a");
      a.href = href;
      a.download = docItem.optimized_file_name || docItem.file_name;
      a.click();
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#B47B2B]/60 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-3.5 dark:border-[#3A251B]">
          <div>
            <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
              {copy.summaryModalTitle}
            </h3>
            <p className="text-xs font-semibold text-[#B47B2B]">{portalTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#2C1810]/60 hover:bg-[#F6F1E7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Zero-Typing 1-Click Auto-Fill Assistant + Form Kit */}
        <div className="mt-4 rounded-2xl border border-[#B47B2B]/50 bg-[#2C1810] p-4 text-[#FFFDF9]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#D4A359]">
            <Wand2 className="h-4 w-4" />
            <span>{copy.autofillTitle}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#F6F1E7]/85">
            {copy.autofillDesc}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              ref={bookmarkRef}
              onClick={(e) => e.preventDefault()}
              draggable
              className="inline-flex min-h-[38px] cursor-grab items-center gap-1.5 rounded-xl bg-[#B47B2B] px-3.5 py-1.5 text-xs font-bold text-[#140D0A] shadow-sm active:cursor-grabbing"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{copy.autofillDragLabel}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              {copiedScript ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#D4A359]" />
              )}
              <span>
                {copiedScript
                  ? copy.autofillCopiedScriptBtn
                  : copy.autofillCopyScriptBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFormKit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5 text-[#D4A359]" />
              <span>{copy.autofillDownloadJsonBtn}</span>
            </button>

            {(photoDoc || sigDoc) && (
              <button
                type="button"
                onClick={handleDownloadExamReadyMedia}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1E6B52] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#185641]"
              >
                <ImageDown className="h-3.5 w-3.5" />
                <span>{copy.downloadMediaKitBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Field Copy Palette */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {preFilledRows.map(([label, value]) => {
            const isCopied = copiedField === label;
            return (
              <div
                key={label}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-2.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
              >
                <div className="min-w-0">
                  <span className="block text-xs text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
                    {label}
                  </span>
                  <span className="block truncate font-bold text-[#2C1810] dark:text-[#FFFDF9]">
                    {value || "—"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyValue(label, value)}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[#E5D9C5] bg-white px-2.5 py-1 text-xs font-bold text-[#2C1810] hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359]"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1E6B52]" />
                      <span>{copy.copiedFieldBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#B47B2B]" />
                      <span>{copy.copyFieldBtn}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2.5 border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
          <a
            href={officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
          >
            <span>{copy.openPortalAgainBtn}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
