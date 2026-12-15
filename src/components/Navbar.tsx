"use client";

import { useState } from "react";
import {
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
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface NavbarProps {
  lang: Language;
  onSelectLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  userEmail: string | null;
  onSignOut: () => void;
}

export function Navbar({
  lang,
  onSelectLang,
  darkMode,
  onToggleDark,
  userEmail,
  onSignOut,
}: NavbarProps) {
  const copy = t(lang);
  const [showManual, setShowManual] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) {
      setAuthNotice(
        lang === "hi"
          ? "Google लॉगिन के लिए Vercel में Supabase Keys सेट करें (फिलहाल आप सीधे फॉर्म भर सकते हैं)।"
          : "Configure Supabase OAuth keys in Vercel to enable live Google Sign-In (you can submit directly below)."
      );
      setTimeout(() => setAuthNotice(null), 4000);
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
    } catch {
      setAuthNotice("Unable to initiate Google Sign-In.");
      setTimeout(() => setAuthNotice(null), 3500);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FAF8F5]/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B192C]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B192C] text-[#C59B27] shadow-sm ring-1 ring-[#C59B27]/40 dark:bg-[#132743]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0B192C] dark:text-[#FAF8F5] sm:text-lg">
              {copy.brandName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* EN | हिंदी Toggle */}
            <div
              className="inline-flex rounded-xl border border-[#E6DFD3] bg-[#F3EFE8] p-0.5 dark:border-slate-700 dark:bg-[#132743]"
              role="group"
              aria-label="Language Selector"
            >
              <button
                type="button"
                onClick={() => onSelectLang("en")}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === "en"
                    ? "bg-[#0B192C] text-[#FAF8F5] shadow-sm dark:bg-[#C59B27] dark:text-[#0B192C]"
                    : "text-[#0B192C]/75 hover:text-[#0B192C] dark:text-[#FAF8F5]/75"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onSelectLang("hi")}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  lang === "hi"
                    ? "bg-[#0B192C] text-[#FAF8F5] shadow-sm dark:bg-[#C59B27] dark:text-[#0B192C]"
                    : "text-[#0B192C]/75 hover:text-[#0B192C] dark:text-[#FAF8F5]/75"
                }`}
              >
                हिंदी
              </button>
            </div>

            {/* Day / Night Icon */}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle Day or Night Theme"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6DFD3] bg-white text-[#0B192C] transition hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#132743] dark:text-[#C59B27]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Continue with Google (Gmail Sign-In) */}
            {userEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                title={userEmail}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B192C] transition hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5]"
              >
                <span className="hidden max-w-[130px] truncate sm:inline">
                  {userEmail}
                </span>
                <LogOut className="h-3.5 w-3.5 text-[#C59B27]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B192C] shadow-sm transition hover:bg-[#F3EFE8] dark:border-slate-700 dark:bg-[#132743] dark:text-[#FAF8F5] dark:hover:bg-[#1E3A5F]"
              >
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

            {/* Menu (☰) / How to Use */}
            <button
              type="button"
              onClick={() => setShowManual(true)}
              aria-label={copy.userManualBtn}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-[#FAF8F5] transition hover:bg-[#132743] dark:bg-[#C59B27] dark:text-[#0B192C]"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden md:inline">{copy.userManualBtn}</span>
            </button>
          </div>
        </div>

        {authNotice && (
          <div className="border-t border-[#C59B27]/30 bg-[#0B192C] px-4 py-2 text-center text-xs font-medium text-[#FAF8F5]">
            {authNotice}
          </div>
        )}
      </header>

      {/* 4-Step Illustrated User Manual Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#C59B27]/40 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#132743]">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#C59B27]" />
                <h2 className="text-base font-bold text-[#0B192C] dark:text-white">
                  {copy.manualTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {copy.manualSteps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] p-4 dark:border-slate-700 dark:bg-[#0B192C]"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B192C] dark:text-[#D4AF37]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C59B27]" />
                    <span>{step.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#0B192C]/75 dark:text-[#FAF8F5]/80">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
