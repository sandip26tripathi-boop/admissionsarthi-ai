import { Language } from "@/types/edupath";

export function pickLang(
  lang: Language,
  en: string,
  hi: string,
  bho: string
): string {
  if (lang === "hi") return hi;
  if (lang === "bho") return bho;
  return en;
}
