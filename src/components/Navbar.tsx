"use client";

import {
  Bot,
  GraduationCap,
  Loader2,
  Moon,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface NavbarProps {
  lang: Language;
  onSelectLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  completionPct: number;
  isRunningAgents: boolean;
  onRunAgents: () => void;
  onOpenWipeModal: () => void;
}

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "hi", label: "हिंदी" },
  { code: "bho", label: "भोजपुरी" },
];

export function Navbar({
  lang,
  onSelectLang,
  darkMode,
  onToggleDark,
  completionPct,
  isRunningAgents,
  onRunAgents,
  onOpenWipeModal,
}: NavbarProps) {
  const copy = t(lang);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {copy.brandName}
              </h1>
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800 sm:inline-flex">
                {copy.profileCompletion}: {completionPct}%
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {copy.brandTagline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Language Switcher */}
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            role="group"
            aria-label="Language Switcher"
          >
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectLang(opt.code)}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === opt.code
                    ? "bg-white text-blue-700 shadow-sm dark:bg-slate-950 dark:text-blue-400"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Day / Night Theme Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle Dark Mode"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* One-Click Data Wipe */}
          <button
            type="button"
            onClick={onOpenWipeModal}
            title={copy.wipeDataBtn}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{copy.wipeDataBtn}</span>
          </button>

          {/* Primary CTA: Match & Lock */}
          <button
            type="button"
            onClick={onRunAgents}
            disabled={isRunningAgents}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {isRunningAgents ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{copy.runningAgents}</span>
              </>
            ) : (
              <>
                <Bot className="h-4 w-4" />
                <span>{copy.runAgentsBtn}</span>
                <Sparkles className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
