"use client";

import { Megaphone } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface NoticeTickerProps {
  lang: Language;
}

export function NoticeTicker({ lang }: NoticeTickerProps) {
  const items = t(lang).tickerItems;

  return (
    <div className="overflow-hidden border-b border-blue-700/30 bg-slate-900 py-2 text-xs font-medium text-white dark:bg-blue-950">
      <div className="flex w-max animate-ticker items-center gap-10 whitespace-nowrap hover:[animation-play-state:paused]">
        {[...items, ...items].map((item, index) => (
          <span key={index} className="inline-flex items-center gap-2">
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
