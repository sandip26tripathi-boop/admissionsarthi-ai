"use client";

import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { AgentPipelineState, Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { pickLang } from "@/lib/lang-utils";

interface AgentPipelineBarProps {
  lang: Language;
  agents: AgentPipelineState[];
}

export function AgentPipelineBar({ lang, agents }: AgentPipelineBarProps) {
  const copy = t(lang);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {copy.agentBarTitle}
        </h2>
        <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
          Groq Llama-3 • Gemini Flash • AICTE / NIRF Verified
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {agents.map((agent) => {
          const isRunning = agent.status === "running";
          const isDone = agent.status === "completed";
          const isFailed = agent.status === "failed";

          return (
            <div
              key={agent.id}
              className={`rounded-xl border p-3 transition ${
                isRunning
                  ? "border-blue-300 bg-blue-50/70 dark:border-blue-700 dark:bg-blue-950/40"
                  : isDone
                  ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-800/70 dark:bg-emerald-950/30"
                  : "border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  #{agent.step}{" "}
                  {pickLang(lang, agent.title_en, agent.title_hi, agent.title_bho)}
                </span>
                {isRunning && (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                )}
                {isDone && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {isFailed && <XCircle className="h-4 w-4 shrink-0 text-rose-600" />}
                {agent.status === "idle" && (
                  <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                {pickLang(lang, agent.summary_en, agent.summary_hi, agent.summary_bho)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
