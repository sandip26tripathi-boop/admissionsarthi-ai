"use client";

import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface FooterProps {
  lang: Language;
}

export function Footer({ lang }: FooterProps) {
  const copy = t(lang).footer;

  return (
    <footer className="mt-10 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:grid-cols-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            AdmissionSarthi AI
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            {copy.tagline}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            {copy.attribution}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {copy.legalTitle}
          </h4>
          <ul className="mt-3 space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <li>
              <Link href="/privacy-policy" className="hover:text-blue-600 hover:underline">
                {copy.privacy}
              </Link>
            </li>
            <li>
              <Link href="/terms-and-conditions" className="hover:text-blue-600 hover:underline">
                {copy.terms}
              </Link>
            </li>
            <li>
              <Link href="/disclaimer" className="hover:text-blue-600 hover:underline">
                {copy.disclaimer}
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-blue-600 hover:underline">
                {copy.refund}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {copy.contactTitle}
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <a
                href="mailto:ask.sandeepktripathi@gmail.com"
                className="hover:underline"
              >
                ask.sandeepktripathi@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <a href="tel:+919039757766" className="hover:underline">
                +91 9039757766 (Mobile / WhatsApp)
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              <span>{copy.location}</span>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
