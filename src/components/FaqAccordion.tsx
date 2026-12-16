"use client";

import { useMemo, useState } from "react";
import { ChevronDown, HelpCircle, Search } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

export function FaqAccordion({ lang }: { lang: Language }) {
  const copy = t(lang);
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return copy.faqs;
    return copy.faqs.filter(
      (item) =>
        item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)
    );
  }, [copy.faqs, searchQuery]);

  return (
    <section
      id="faq"
      className="mt-10 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="h-6 w-6 shrink-0 text-[#B47B2B]" />
          <h2 className="text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-2xl">
            {copy.faqTitle}
          </h2>
        </div>

        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2C1810]/55 dark:text-[#F6F1E7]/55" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOpenIdx(0);
            }}
            placeholder={copy.faqSearchPlaceholder}
            className="min-h-[46px] w-full rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] pl-10 pr-4 text-[15px] text-[#2C1810] focus:border-[#B47B2B] focus:outline-none dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#FFFDF9]"
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-4 text-sm font-medium text-[#2C1810]/80 dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]/80">
            {copy.faqNoResults}
          </div>
        ) : (
          filteredFaqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/70 dark:border-[#3A251B] dark:bg-[#140D0A]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#B47B2B] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#E5D9C5] px-5 py-4 text-base leading-relaxed text-[#2C1810]/85 dark:border-[#3A251B] dark:text-[#F6F1E7]/85">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
