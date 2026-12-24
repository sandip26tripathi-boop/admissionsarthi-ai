"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { getPublicFirebaseEnv, getPublicSupabaseEnv } from "@/lib/env";
import { signInWithFirebaseGoogle } from "@/lib/firebase/client";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface NavbarProps {
  lang: Language;
  onSelectLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  userEmail: string | null;
  onDemoSignIn: (email: string, uid?: string, idToken?: string) => void;
  onSignOut: () => void;
  onGoHome?: () => void;
  onOpenAlerts?: () => void;
  alertsActive?: boolean;
}

export function Navbar({
  lang,
  onSelectLang,
  darkMode,
  onToggleDark,
  userEmail,
  onDemoSignIn,
  onSignOut,
  onGoHome,
  onOpenAlerts,
  alertsActive = false,
}: NavbarProps) {
  const copy = t(lang);
  const [showManual, setShowManual] = useState(false);

  const handleGoogleSignIn = async () => {
    const firebaseEnv = getPublicFirebaseEnv();
    if (firebaseEnv.isConfigured) {
      try {
        const fbRes = await signInWithFirebaseGoogle();
        if (fbRes?.email) {
          onDemoSignIn(fbRes.email, fbRes.uid, fbRes.idToken);
          return;
        }
      } catch {
        // Fall through to Supabase or preview fallback if popup closed/blocked
      }
    }

    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) {
      onDemoSignIn("verified.student@gmail.com");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E5D9C5] bg-[#FFFDF9]/95 backdrop-blur-md dark:border-[#3A251B] dark:bg-[#140D0A]/95">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
          <button
            type="button"
            onClick={onGoHome}
            className="flex min-w-0 items-center gap-2 rounded-xl text-left transition hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-[#B47B2B]/50 sm:gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2C1810] text-[#B47B2B] shadow-sm ring-1 ring-[#B47B2B]/50 sm:h-11 sm:w-11">
              <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <span className="hidden truncate text-base font-bold tracking-tight text-[#2C1810] dark:text-[#F6F1E7] min-[480px]:inline sm:text-xl">
              {copy.brandName}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* EN | हिंदी Toggle */}
            <div
              className="inline-flex rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] p-0.5 sm:p-1 dark:border-[#3A251B] dark:bg-[#221611]"
              role="group"
              aria-label="Language Selector"
            >
              <button
                type="button"
                onClick={() => onSelectLang("en")}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:min-h-[38px] sm:px-3.5 sm:text-sm ${
                  lang === "en"
                    ? "bg-[#2C1810] text-[#FFFDF9] shadow-sm dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onSelectLang("hi")}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:min-h-[38px] sm:px-3.5 sm:text-sm ${
                  lang === "hi"
                    ? "bg-[#2C1810] text-[#FFFDF9] shadow-sm dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                हिंदी
              </button>
            </div>

            {/* Alerts Bell Button (replaces overlapping mobile floating pill) */}
            {onOpenAlerts && (
              <button
                type="button"
                onClick={onOpenAlerts}
                title={lang === "hi" ? "मेरे लाइव अलर्ट" : "Alerts"}
                aria-label={
                  lang === "hi" ? "मेरे लाइव अलर्ट खोलें" : "Open Live Alerts"
                }
                className="relative inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#B47B2B]/60 bg-[#FFFDF9] px-2 text-sm font-semibold text-[#2C1810] transition hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359] sm:min-h-[44px] sm:min-w-[44px] lg:px-3"
              >
                <Bell className="h-4 w-4 text-[#B47B2B] sm:h-[18px] sm:w-[18px]" />
                <span className="hidden lg:inline">
                  {lang === "hi" ? "अलर्ट" : "Alerts"}
                </span>
                {alertsActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#1E6B52] ring-2 ring-[#FFFDF9] dark:ring-[#221611]"
                  />
                )}
              </button>
            )}

            {/* Day / Night Icon */}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle Day or Night Theme"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] transition hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359] sm:min-h-[44px] sm:min-w-[44px]"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>

            {/* Google Sign-In Status */}
            {userEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                title={userEmail}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-2.5 py-2 text-sm font-semibold text-[#1E6B52] transition hover:bg-[#1E6B52]/20 dark:text-emerald-300 sm:min-h-[44px] sm:px-3.5"
              >
                <span className="hidden max-w-[160px] truncate sm:inline">
                  {userEmail}
                </span>
                <LogOut className="h-4 w-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#E5D9C5] bg-[#FFFDF9] px-2.5 py-2 text-sm font-semibold text-[#2C1810] shadow-sm transition hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#F6F1E7] sm:min-h-[44px] sm:px-3.5"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span className="hidden sm:inline">{copy.signInGoogle}</span>
              </button>
            )}

            {/* Direct Link to Full Bilingual User Guide */}
            <Link
              href="/guide"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#B47B2B]/50 bg-[#FFFDF9] px-2.5 py-2 text-sm font-semibold text-[#2C1810] transition hover:bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359] sm:min-h-[44px] sm:px-3.5"
            >
              <BookOpen className="h-4 w-4 text-[#B47B2B]" />
              <span className="hidden lg:inline">
                {lang === "hi" ? "उपयोग गाइड" : "User Guide"}
              </span>
            </Link>

            {/* Menu (☰) / How to Use */}
            <button
              type="button"
              onClick={() => setShowManual(true)}
              aria-label={copy.userManualBtn}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#2C1810] px-2.5 py-2 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A] sm:min-h-[44px] sm:px-4"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden md:inline">{copy.userManualBtn}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Comprehensive 6-Step Illustrated User Manual Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-4 dark:border-[#3A251B]">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-6 w-6 text-[#B47B2B]" />
                <h2 className="text-xl font-bold text-[#2C1810] dark:text-[#F6F1E7]">
                  {copy.manualTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="rounded-lg p-2 text-[#2C1810]/60 hover:bg-[#F6F1E7] dark:text-[#F6F1E7]/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {copy.manualSteps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-4 dark:border-[#3A251B] dark:bg-[#140D0A]"
                >
                  <div className="flex items-center gap-2 text-base font-bold text-[#2C1810] dark:text-[#D4A359]">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E6B52]" />
                    <span>{step.title}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end border-t border-[#E5D9C5] pt-4 dark:border-[#3A251B]">
              <Link
                href="/guide"
                onClick={() => setShowManual(false)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <BookOpen className="h-4 w-4" />
                <span>
                  {lang === "hi"
                    ? "पूरी 9-चरणीय उपयोग गाइड खोलें →"
                    : "Open Full 9-Step User Guide →"}
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
