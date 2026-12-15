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
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { OnboardingSection } from "@/components/OnboardingSection";
import { FinalActionDesk } from "@/components/FinalActionDesk";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Footer } from "@/components/Footer";
import { AiHelpChatbot } from "@/components/AiHelpChatbot";

export default function AdmissionSarthiPage() {
  const [lang, setLang] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [step, setStep] = useState<"onboarding" | "action_desk">("onboarding");
  const [student, setStudent] = useState<StudentProfile>(EMPTY_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [admissionResult, setAdmissionResult] =
    useState<AutoAdmissionResult | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const copy = t(lang);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) return;

    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        if (data.user?.email) {
          setUserEmail(data.user.email);
          setStudent((prev) =>
            prev.email ? prev : { ...prev, email: data.user!.email ?? "" }
          );
        }
      });
    } catch {
      // Safe fallback when Supabase client is not active
    }
  }, []);

  const handleSignOut = async () => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (isConfigured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    setUserEmail(null);
  };

  const handleActivateAutoAdmission = async (updatedProfile: StudentProfile) => {
    setStudent(updatedProfile);
    setIsActivating(true);

    try {
      const res = await fetch("/api/agents/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile }),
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

      setStep("action_desk");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsActivating(false);
    }
  };

  const handleWipeData = async () => {
    await fetch("/api/account/wipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    setStudent(EMPTY_STUDENT_PROFILE);
    setDocuments([]);
    setAdmissionResult(null);
    setStep("onboarding");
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
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {wipeToast && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            {copy.footer.wipeDone}
          </div>
        )}

        {step === "onboarding" || !admissionResult ? (
          <OnboardingSection
            lang={lang}
            profile={student}
            documents={documents}
            isActivating={isActivating}
            onAddDocument={(doc) => setDocuments((prev) => [doc, ...prev])}
            onActivate={handleActivateAutoAdmission}
          />
        ) : (
          <FinalActionDesk
            lang={lang}
            student={student}
            result={admissionResult}
            onEditProfile={() => setStep("onboarding")}
          />
        )}

        <FaqAccordion lang={lang} />
      </main>

      <Footer lang={lang} onWipeData={handleWipeData} />
      <AiHelpChatbot lang={lang} />
    </div>
  );
}
