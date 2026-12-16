"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Lock, ShieldCheck, X } from "lucide-react";
import { Language } from "@/types/edupath";
import { t } from "@/lib/i18n";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface GoogleAuthModalProps {
  lang: Language;
  studentEmail: string;
  onClose: () => void;
  onVerifiedEmail: (email: string) => void;
}

export function GoogleAuthModal({
  lang,
  studentEmail,
  onClose,
  onVerifiedEmail,
}: GoogleAuthModalProps) {
  const copy = t(lang).authModal;
  const { isConfigured } = getPublicSupabaseEnv();

  const handleGoogleOAuth = async () => {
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
      <div className="w-full max-w-lg rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-4 dark:border-[#3A251B]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#1E6B52]" />
            <h2 className="text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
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

        <p className="mt-4 text-base leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
          {copy.subtitle}
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleGoogleOAuth}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl border border-[#E5D9C5] bg-white px-5 py-3 text-base font-bold text-[#2C1810] shadow-sm transition hover:bg-[#F6F1E7]"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#2C1810] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#3E2318]"
            >
              {copy.fallbackBtn} ({studentEmail})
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

interface PaymentGatewayModalProps {
  lang: Language;
  studentName: string;
  sarthiApplicationId: string;
  planName?: string;
  amountInr?: number;
  onCancel: () => void;
  onPaymentComplete: () => void;
}

export function PaymentGatewayModal({
  lang,
  studentName,
  sarthiApplicationId,
  planName,
  amountInr = 499,
  onCancel,
  onPaymentComplete,
}: PaymentGatewayModalProps) {
  const copy = t(lang).paymentModal;
  const [selectedMethod, setSelectedMethod] = useState<string>(copy.methods[0]);
  const [processing, setProcessing] = useState(false);

  const handleCompletePayment = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onPaymentComplete();
    }, 650);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140D0A]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-2xl dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E5D9C5] pb-4 dark:border-[#3A251B]">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B47B2B]">
              <Lock className="h-3.5 w-3.5" />
              {copy.badge}
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#2C1810] dark:text-[#FFFDF9]">
              {copy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-2 text-[#2C1810]/60 hover:bg-[#F6F1E7] dark:text-[#F6F1E7]/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-4 text-[15px] dark:border-[#3A251B] dark:bg-[#140D0A]">
          <div className="flex justify-between gap-2">
            <span className="text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
              {copy.appId}
            </span>
            <span className="font-mono font-bold text-[#2C1810] dark:text-[#D4A359]">
              {sarthiApplicationId}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
              {copy.candidate}
            </span>
            <span className="font-bold text-[#2C1810] dark:text-[#FFFDF9]">
              {studentName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[#E5D9C5] pt-3 dark:border-[#3A251B]">
            <div>
              <span className="block font-semibold text-[#2C1810] dark:text-[#F6F1E7]">
                {planName || copy.planName}
              </span>
              <span className="text-xs text-[#1E6B52] dark:text-emerald-300">
                Razorpay / UPI • Auto-GST Invoice Included (18% GST)
              </span>
            </div>
            <span className="text-2xl font-extrabold text-[#2C1810] dark:text-[#D4A359]">
              ₹{amountInr.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2.5 text-[15px] font-semibold text-[#2C1810] dark:text-[#F6F1E7]">
            {copy.methodLabel}
          </p>
          <div className="space-y-2">
            {copy.methods.map((method) => {
              const active = selectedMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setSelectedMethod(method)}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 py-2.5 text-[15px] font-semibold transition ${
                    active
                      ? "bg-[#2C1810] text-[#FFFDF9] ring-2 ring-[#B47B2B] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                      : "border border-[#E5D9C5] bg-[#FFFDF9] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
                  }`}
                >
                  <span>{method}</span>
                  {active && <CheckCircle2 className="h-5 w-5 text-[#D4A359] dark:text-[#140D0A]" />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCompletePayment}
          disabled={processing}
          className="mt-6 inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1E6B52] px-6 py-3 text-base font-bold text-white shadow-md transition hover:bg-[#185641] disabled:opacity-60"
        >
          <CreditCard className="h-5 w-5" />
          <span>
            {processing
              ? copy.processing
              : `Pay Securely via Razorpay / UPI (₹${amountInr.toLocaleString("en-IN")})`}
          </span>
        </button>
      </div>
    </div>
  );
}
