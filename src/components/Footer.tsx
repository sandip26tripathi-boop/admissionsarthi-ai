"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Mail, MapPin, Phone, Trash2 } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface FooterProps {
  lang: Language;
  onWipeData: () => Promise<void>;
}

export function Footer({ lang, onWipeData }: FooterProps) {
  const copy = t(lang).footer;
  const [showModal, setShowModal] = useState(false);

  const handleConfirmWipe = async () => {
    await onWipeData();
    setShowModal(false);
  };

  return (
    <footer className="mt-12 border-t border-[#E6DFD3] bg-white dark:border-slate-800 dark:bg-[#0B192C]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="max-w-lg space-y-2">
            <h3 className="text-base font-bold text-[#0B192C] dark:text-[#FAF8F5]">
              AdmissionSarthi AI
            </h3>
            <p className="text-xs font-medium leading-relaxed text-[#0B192C]/80 dark:text-[#FAF8F5]/80">
              {copy.attribution}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#0B192C]/70 dark:text-[#FAF8F5]/70">
              <a
                href="mailto:ask.sandeepktripathi@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#C59B27] hover:underline"
              >
                <Mail className="h-3.5 w-3.5 text-[#C59B27]" />
                ask.sandeepktripathi@gmail.com
              </a>
              <a
                href="tel:+919039757766"
                className="inline-flex items-center gap-1.5 hover:text-[#C59B27] hover:underline"
              >
                <Phone className="h-3.5 w-3.5 text-[#C59B27]" />
                +91 9039757766
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#C59B27]" />
                {copy.location}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <nav
              aria-label="Legal Navigation"
              className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#0B192C]/80 dark:text-[#FAF8F5]/80"
            >
              <Link href="/privacy-policy" className="hover:text-[#C59B27] hover:underline">
                {copy.privacy}
              </Link>
              <Link
                href="/terms-and-conditions"
                className="hover:text-[#C59B27] hover:underline"
              >
                {copy.terms}
              </Link>
              <Link href="/disclaimer" className="hover:text-[#C59B27] hover:underline">
                {copy.disclaimer}
              </Link>
              <Link href="/refund-policy" className="hover:text-[#C59B27] hover:underline">
                {copy.refund}
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{copy.wipeBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl dark:border-rose-900 dark:bg-[#132743]">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h4 className="text-base font-bold">{copy.wipeTitle}</h4>
            </div>
            <p className="mt-3 text-sm text-[#0B192C]/75 dark:text-[#FAF8F5]/80">
              {copy.wipeDesc}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[40px] rounded-xl border border-[#E6DFD3] px-4 py-2 text-xs font-semibold text-[#0B192C] dark:border-slate-700 dark:text-[#FAF8F5]"
              >
                {copy.wipeCancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmWipe}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {copy.wipeConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
