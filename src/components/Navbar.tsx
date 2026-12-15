"use client";

import { Bot, GraduationCap, Languages, Loader2, Sparkles } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
  completionPct: number;
  isRunningAgents: boolean;
  onRunAgents: () => void;
}

export function Navbar({
  lang,
  onToggleLang,
  completionPct,
  isRunningAgents,
  onRunAgents,
}: NavbarProps) {
  const copy = t(lang);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {copy.brandName}
              </h1>
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                {copy.profileCompletion}: {completionPct}%
              </span>
            </div>
            <p className="text-xs text-slate-500">{copy.brandTagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            aria-label="Toggle Language"
          >
            <Languages className="h-4 w-4 text-blue-600" />
            <span>{lang === "hi" ? "English" : "हिंदी"}</span>
          </button>

          <button
            type="button"
            onClick={onRunAgents}
            disabled={isRunningAgents}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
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
