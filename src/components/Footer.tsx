"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Mail, MapPin, Phone, ShieldCheck, Trash2 } from "lucide-react";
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
    <footer className="mt-14 border-t border-[#E5D9C5] bg-[#FFFDF9] dark:border-[#3A251B] dark:bg-[#221611]">
      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-xl space-y-2.5">
            <h3 className="text-lg font-bold text-[#2C1810] dark:text-[#FFFDF9]">
              AdmissionSarthi AI
            </h3>
            <p className="text-[15px] font-medium leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
              {copy.attribution}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[15px] text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              <a
                href="mailto:ask.sandeepktripathi@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#B47B2B] hover:underline"
              >
                <Mail className="h-4 w-4 text-[#B47B2B]" />
                ask.sandeepktripathi@gmail.com
              </a>
              <a
                href="tel:+919039757766"
                className="inline-flex items-center gap-1.5 hover:text-[#B47B2B] hover:underline"
              >
                <Phone className="h-4 w-4 text-[#B47B2B]" />
                +91 9039757766
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#B47B2B]" />
                {copy.location}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <nav
              aria-label="Legal Navigation"
              className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold text-[#2C1810]/85 dark:text-[#F6F1E7]/85"
            >
              <Link href="/guide" className="font-bold text-[#8A5A19] hover:text-[#B47B2B] hover:underline dark:text-[#D4A359]">
                {lang === "hi" ? "उपयोग गाइड (User Guide)" : "User Guide / उपयोग गाइड"}
              </Link>
              <Link href="/privacy" className="hover:text-[#B47B2B] hover:underline">
                {lang === "hi" ? "गोपनीयता नीति (Privacy Policy)" : "Privacy Policy"}
              </Link>
              <Link
                href="/terms"
                className="hover:text-[#B47B2B] hover:underline"
              >
                {lang === "hi" ? "नियम व अस्वीकरण (Terms)" : "Terms & Disclaimer"}
              </Link>
              <Link href="/disclaimer" className="hover:text-[#B47B2B] hover:underline">
                {copy.disclaimer}
              </Link>
              <Link href="/refund-policy" className="hover:text-[#B47B2B] hover:underline">
                {copy.refund}
              </Link>
              <Link href="/partner" className="hover:text-[#B47B2B] hover:underline">
                {lang === "hi" ? "स्कूल / पार्टनर डेस्क" : "School / Partner Desk"}
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
              <span>{copy.wipeBtn}</span>
            </button>
          </div>
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#C8A97E] bg-[#EFE6D5] p-4 text-xs leading-relaxed text-[#2C1810] shadow-sm dark:border-[#C8A97E]/40 dark:bg-[#1A100C] dark:text-[#F6F1E7]/90 sm:p-5 sm:text-[13px]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8A5A19] dark:text-[#D4A359]" />
          <p>{t(lang).counsellingDesk.aiDisclaimer}</p>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-[#FFFDF9] p-6 shadow-xl dark:border-rose-900 dark:bg-[#221611]">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h4 className="text-lg font-bold">{copy.wipeTitle}</h4>
            </div>
            <p className="mt-3 text-base text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
              {copy.wipeDesc}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[44px] rounded-xl border border-[#E5D9C5] px-4 py-2 text-sm font-semibold text-[#2C1810] dark:border-[#3A251B] dark:text-[#F6F1E7]"
              >
                {copy.wipeCancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmWipe}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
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
