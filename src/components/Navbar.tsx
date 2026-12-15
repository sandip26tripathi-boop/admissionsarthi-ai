"use client";

import { GraduationCap, Moon, Sun } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface NavbarProps {
  lang: Language;
  onSelectLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
}

export function Navbar({
  lang,
  onSelectLang,
  darkMode,
  onToggleDark,
}: NavbarProps) {
  const copy = t(lang);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FAF8F5]/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B192C]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B192C] text-[#C59B27] shadow-sm ring-1 ring-[#C59B27]/40 dark:bg-[#132743]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-base font-bold tracking-tight text-[#0B192C] dark:text-[#FAF8F5] sm:text-lg">
            {copy.brandName}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* EN | हिंदी Toggle */}
          <div
            className="inline-flex rounded-xl border border-[#E6DFD3] bg-[#F3EFE8] p-0.5 dark:border-slate-700 dark:bg-[#132743]"
            role="group"
            aria-label="Language Selector"
          >
            <button
              type="button"
              onClick={() => onSelectLang("en")}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                lang === "en"
                  ? "bg-[#0B192C] text-[#FAF8F5] shadow-sm dark:bg-[#C59B27] dark:text-[#0B192C]"
                  : "text-[#0B192C]/75 hover:text-[#0B192C] dark:text-[#FAF8F5]/75 dark:hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onSelectLang("hi")}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                lang === "hi"
                  ? "bg-[#0B192C] text-[#FAF8F5] shadow-sm dark:bg-[#C59B27] dark:text-[#0B192C]"
                  : "text-[#0B192C]/75 hover:text-[#0B192C] dark:text-[#FAF8F5]/75 dark:hover:text-white"
              }`}
            >
              हिंदी
            </button>
          </div>

          {/* Day / Night Icon */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle Day or Night Theme"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#0B192C] transition hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#132743] dark:text-[#C59B27] dark:hover:bg-[#1E3A5F]"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
