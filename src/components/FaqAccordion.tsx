"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface FaqAccordionProps {
  lang: Language;
}

export function FaqAccordion({ lang }: FaqAccordionProps) {
  const copy = t(lang);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mt-10 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#132743] sm:p-8">
      <h2 className="text-lg font-bold text-[#0B192C] dark:text-white">
        {copy.faqTitle}
      </h2>

      <div className="mt-4 divide-y divide-[#E6DFD3] dark:divide-slate-700">
        {copy.faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="py-3">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-[#0B192C] dark:text-[#FAF8F5]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#C59B27] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-2 text-xs leading-relaxed text-[#0B192C]/75 dark:text-[#FAF8F5]/80">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
