"use client";

import { Lock, ShieldCheck, X } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { getPublicFirebaseEnv, getPublicSupabaseEnv } from "@/lib/env";
import { signInWithFirebaseGoogle } from "@/lib/firebase/client";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface GoogleAuthModalProps {
  lang: Language;
  studentEmail: string;
  onClose: () => void;
  onVerifiedEmail: (email: string, uid?: string, idToken?: string) => void;
}

export function GoogleAuthModal({
  lang,
  studentEmail,
  onClose,
  onVerifiedEmail,
}: GoogleAuthModalProps) {
  const copy = t(lang).authModal;
  const { isConfigured } = getPublicSupabaseEnv();

  const handleOAuth = async () => {
    const firebaseEnv = getPublicFirebaseEnv();
    if (firebaseEnv.isConfigured) {
      try {
        const fbRes = await signInWithFirebaseGoogle();
        if (fbRes?.email) {
          onVerifiedEmail(fbRes.email, fbRes.uid, fbRes.idToken);
          return;
        }
      } catch {
        // Fallback to Supabase OAuth or demo sign-in
      }
    }

    if (!isConfigured) {
      onVerifiedEmail(studentEmail || "verified.student@gmail.com");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B47B2B]">
              <ShieldCheck className="h-4 w-4" />
              DPDP Act 2023 • 100% Free
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
              {copy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#2C1810]/60 hover:bg-[#F6F1E7] dark:text-[#F6F1E7]/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-base leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
          {copy.subtitle}
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleOAuth}
            className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl border border-[#E5D9C5] bg-white px-5 py-3 text-base font-bold text-[#2C1810] shadow-sm transition hover:bg-[#F6F1E7]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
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
            <span>{copy.googleBtn}</span>
          </button>

          {isConfigured && (
            <button
              type="button"
              onClick={() =>
                onVerifiedEmail(studentEmail || "verified.student@gmail.com")
              }
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2C1810] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#3E2318]"
            >
              <Lock className="h-4 w-4 text-[#D4A359]" />
              <span>
                {copy.fallbackBtn} ({studentEmail})
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full text-center text-sm font-semibold text-[#2C1810]/70 hover:underline dark:text-[#F6F1E7]/70"
        >
          {copy.close}
        </button>
      </div>
    </div>
  );
}
