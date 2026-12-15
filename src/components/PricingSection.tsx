"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Sparkles } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface PricingSectionProps {
  lang: Language;
}

export function PricingSection({ lang }: PricingSectionProps) {
  const copy = t(lang).pricing;
  const [proActive, setProActive] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="text-center">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {copy.subtitle}
        </p>
      </div>

      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
        {/* Free Tier */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/50">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {copy.freeTitle}
            </h3>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {copy.freePrice}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {copy.freePeriod}
              </span>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
              {copy.freeFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pro Razorpay-Ready Tier */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-blue-600 bg-blue-50/30 p-5 dark:bg-blue-950/20">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {copy.proTitle}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <Sparkles className="h-3 w-3" /> Razorpay Ready
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-blue-700 dark:text-blue-400">
                {copy.proPrice}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {copy.proPeriod}
              </span>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
              {copy.proFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setProActive(true)}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <CreditCard className="h-4 w-4" />
            <span>{proActive ? copy.proActivated : copy.proCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
