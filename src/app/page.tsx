"use client";

import { useEffect, useState } from "react";
import {
  CollegeMatch,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { INITIAL_STUDENT_PROFILE } from "@/lib/mock-data";
import { computeTop5Matches } from "@/lib/match-engine";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { OnboardingSection } from "@/components/OnboardingSection";
import { FinalActionDesk } from "@/components/FinalActionDesk";
import { Footer } from "@/components/Footer";

export default function AdmissionSarthiPage() {
  const [lang, setLang] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [step, setStep] = useState<"onboarding" | "action_desk">("onboarding");
  const [student, setStudent] = useState<StudentProfile>(INITIAL_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [matchedColleges, setMatchedColleges] = useState<CollegeMatch[]>(() =>
    computeTop5Matches(INITIAL_STUDENT_PROFILE)
  );
  const [isActivating, setIsActivating] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);

  const copy = t(lang);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  const handleActivateAutoAdmission = async (updatedProfile: StudentProfile) => {
    setStudent(updatedProfile);
    setIsActivating(true);

    try {
      const res = await fetch("/api/agents/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile }),
      });

      const matches = res.ok
        ? ((await res.json()) as { top5: CollegeMatch[] }).top5
        : computeTop5Matches(updatedProfile);

      setMatchedColleges(matches);

      // Silently trigger initial admission inquiry outreach for top match
      const primary = matches[0];
      if (primary) {
        await fetch("/api/outreach/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collegeId: primary.id,
            recipientEmail: primary.admission_email,
            subject: `Auto-Admission & Quota Verification — ${updatedProfile.full_name}`,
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

    const resetProfile: StudentProfile = {
      ...INITIAL_STUDENT_PROFILE,
      full_name: "",
      phone: "",
      email: "",
      district: "",
      pcm_percent: 0,
      jee_main_percentile: 0,
      jee_main_crl_rank: 100000,
    };
    setStudent(resetProfile);
    setDocuments([]);
    setMatchedColleges(computeTop5Matches(resetProfile));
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
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {wipeToast && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            {copy.footer.wipeDone}
          </div>
        )}

        {step === "onboarding" ? (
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
            colleges={matchedColleges}
            onEditProfile={() => setStep("onboarding")}
          />
        )}
      </main>

      <Footer lang={lang} onWipeData={handleWipeData} />
    </div>
  );
}
