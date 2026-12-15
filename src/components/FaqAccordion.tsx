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
    <section className="mt-10 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
      <h2 className="text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[26px]">
        {copy.faqTitle}
      </h2>

      <div className="mt-5 divide-y divide-[#E5D9C5] dark:divide-[#3A251B]">
        {copy.faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="py-4">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 py-1 text-left text-base font-semibold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[17px]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#B47B2B] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/85 sm:text-base">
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
