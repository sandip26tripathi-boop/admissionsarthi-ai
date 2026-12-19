"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, ShieldCheck } from "lucide-react";
import { Language } from "@/types/edupath";

interface BilingualLegalShellProps {
  titleEn: string;
  titleHi: string;
  badgeEn: string;
  badgeHi: string;
  updatedAt: string;
  renderContent: (lang: Language) => React.ReactNode;
}

export function BilingualLegalShell({
  titleEn,
  titleHi,
  badgeEn,
  badgeHi,
  updatedAt,
  renderContent,
}: BilingualLegalShellProps) {
  const [lang, setLang] = useState<Language>("en");

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <header className="sticky top-0 z-30 border-b border-[#E5D9C5] bg-[#FFFDF9]/95 backdrop-blur-md dark:border-[#3A251B] dark:bg-[#140D0A]/95">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-base font-bold text-[#2C1810] hover:text-[#B47B2B] dark:text-[#F6F1E7]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2C1810] text-[#B47B2B] ring-1 ring-[#B47B2B]/50">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span>AdmissionSarthi AI</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] p-1 dark:border-[#3A251B] dark:bg-[#221611]"
              role="group"
              aria-label="Legal Language Switcher"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`min-h-[36px] rounded-lg px-3.5 py-1 text-sm font-bold transition ${
                  lang === "en"
                    ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`min-h-[36px] rounded-lg px-3.5 py-1 text-sm font-bold transition ${
                  lang === "hi"
                    ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                हिंदी
              </button>
            </div>

            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2C1810] px-4 py-1.5 text-sm font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{lang === "hi" ? "होम पर लौटें" : "Back to App"}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D9C5] pb-4 dark:border-[#3A251B]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52]/10 px-3.5 py-1 text-xs font-extrabold text-[#1E6B52] dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              {lang === "hi" ? badgeHi : badgeEn}
            </span>
            <span className="text-xs font-semibold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
              Updated: {updatedAt}
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9] sm:text-3xl">
            {lang === "hi" ? titleHi : titleEn}
          </h1>

          <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-[#2C1810]/90 dark:text-[#F6F1E7]/90 sm:text-base">
            {renderContent(lang)}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5D9C5] pt-5 text-sm dark:border-[#3A251B]">
            <nav className="flex flex-wrap gap-4 font-bold text-[#8A5A19] dark:text-[#D4A359]">
              <Link href="/privacy" className="underline hover:opacity-80">
                Privacy Policy
              </Link>
              <Link href="/terms" className="underline hover:opacity-80">
                Terms &amp; Disclaimer
              </Link>
              <Link href="/guide" className="underline hover:opacity-80">
                User Guide / उपयोग गाइड
              </Link>
            </nav>
            <p className="text-xs text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
              Contact: ask.sandeepktripathi@gmail.com | +91 9039757766
            </p>
          </div>
        </article>
      </main>
    </div>
  );
}
