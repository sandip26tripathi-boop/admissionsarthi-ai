"use client";

import { useEffect, useState } from "react";
import {
  AutoAdmissionResult,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { EMPTY_STUDENT_PROFILE } from "@/lib/mock-data";
import { computeAutoAdmissionResult } from "@/lib/match-engine";
import { getPublicPaymentConfig, getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { OnboardingSection } from "@/components/OnboardingSection";
import {
  GoogleAuthModal,
  PaymentGatewayModal,
} from "@/components/AuthAndPaymentModals";
import { FinalAdmissionResult } from "@/components/FinalAdmissionResult";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Footer } from "@/components/Footer";
import { AiHelpChatbot } from "@/components/AiHelpChatbot";

const DRAFT_STORAGE_KEY = "sarthi_pending_funnel_v1";

export default function AdmissionSarthiPage() {
  const [lang, setLang] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [funnelStage, setFunnelStage] = useState<"form" | "result">("form");
  const [student, setStudent] = useState<StudentProfile>(EMPTY_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [admissionResult, setAdmissionResult] =
    useState<AutoAdmissionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const copy = t(lang);
  const { enablePayment } = getPublicPaymentConfig();

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    const restorePendingAfterOAuth = (verifiedEmail: string | null) => {
      try {
        const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          student: StudentProfile;
          admissionResult: AutoAdmissionResult;
        };
        if (parsed?.student && parsed?.admissionResult && verifiedEmail) {
          setStudent(parsed.student);
          setAdmissionResult(parsed.admissionResult);
          setShowAuthModal(false);
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          if (enablePayment) {
            setShowPaymentModal(true);
          } else {
            setFunnelStage("result");
          }
        }
      } catch {
        // Ignore corrupt session draft
      }
    };

    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) return;

    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        const email = data.user?.email ?? null;
        if (email) {
          setUserEmail(email);
          setStudent((prev) => (prev.email ? prev : { ...prev, email }));
          restorePendingAfterOAuth(email);
        }
      });
    } catch {
      // Safe fallback
    }
  }, [enablePayment]);

  const handleSignOut = async () => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (isConfigured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    setUserEmail(null);
  };

  // Funnel: Step 1 (Form) -> Step 2 (Google Sign-In) -> Step 3 (Direct Result when NEXT_PUBLIC_ENABLE_PAYMENT=false)
  const handleSubmitForm = async (updatedProfile: StudentProfile) => {
    setStudent(updatedProfile);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/agents/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: updatedProfile,
          docsCount: Math.max(documents.length, updatedProfile.digilocker_fetched ? 1 : 0),
        }),
      });

      const result: AutoAdmissionResult = res.ok
        ? ((await res.json()) as AutoAdmissionResult)
        : computeAutoAdmissionResult(updatedProfile);

      setAdmissionResult(result);

      const primary = result.top5[0];
      if (primary) {
        await fetch("/api/outreach/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collegeId: primary.id,
            recipientEmail: primary.admission_email,
            subject: `Auto-Admission & Quota Verification (${result.sarthiApplicationId}) — ${updatedProfile.full_name}`,
            body: `Verified profile submitted for ${primary.branch_name} (${primary.quota_applied}).`,
          }),
        }).catch(() => null);
      }

      if (!userEmail) {
        try {
          sessionStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({ student: updatedProfile, admissionResult: result })
          );
        } catch {
          // Ignore storage quota errors
        }
        setShowAuthModal(true);
      } else if (enablePayment) {
        setShowPaymentModal(true);
      } else {
        setFunnelStage("result");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthVerified = (email: string) => {
    setUserEmail(email);
    setShowAuthModal(false);
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }

    if (enablePayment) {
      setShowPaymentModal(true);
    } else {
      setFunnelStage("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePaymentComplete = () => {
    setShowPaymentModal(false);
    setFunnelStage("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleWipeData = async () => {
    await fetch("/api/account/wipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setStudent(EMPTY_STUDENT_PROFILE);
    setDocuments([]);
    setAdmissionResult(null);
    setFunnelStage("form");
    setShowAuthModal(false);
    setShowPaymentModal(false);
    setWipeToast(true);
    setTimeout(() => setWipeToast(false), 4500);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        lang={lang}
        onSelectLang={setLang}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((prev) => !prev)}
        userEmail={userEmail}
        onDemoSignIn={(email) => setUserEmail(email)}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {wipeToast && (
          <div className="mb-6 rounded-2xl border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-5 py-4 text-base font-semibold text-[#1E6B52] dark:text-emerald-300">
            {copy.footer.wipeDone}
          </div>
        )}

        {funnelStage === "form" || !admissionResult ? (
          <OnboardingSection
            lang={lang}
            profile={student}
            documents={documents}
            isSubmitting={isSubmitting}
            onAddDocument={(doc) => setDocuments((prev) => [doc, ...prev])}
            onSubmitForVerification={handleSubmitForm}
          />
        ) : (
          <FinalAdmissionResult
            lang={lang}
            student={student}
            result={admissionResult}
            onEditApplication={() => setFunnelStage("form")}
          />
        )}

        <FaqAccordion lang={lang} />
      </main>

      <Footer lang={lang} onWipeData={handleWipeData} />
      <AiHelpChatbot lang={lang} />

      {showAuthModal && (
        <GoogleAuthModal
          lang={lang}
          studentEmail={student.email}
          onClose={() => setShowAuthModal(false)}
          onVerifiedEmail={handleAuthVerified}
        />
      )}

      {enablePayment && showPaymentModal && admissionResult && (
        <PaymentGatewayModal
          lang={lang}
          studentName={student.full_name}
          sarthiApplicationId={admissionResult.sarthiApplicationId}
          onCancel={() => setShowPaymentModal(false)}
          onPaymentComplete={handlePaymentComplete}
        />
      )}
    </div>
  );
}
