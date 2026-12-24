"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AutoAdmissionResult,
  DocumentItem,
  ExamCalendarEntry,
  Language,
  PersonalizedAlertItem,
  StudentProfile,
} from "@/types/edupath";
import { EMPTY_STUDENT_PROFILE } from "@/lib/mock-data";
import {
  computeAutoAdmissionResult,
  evaluateTrackedExams,
} from "@/lib/match-engine";
import { getPublicSupabaseEnv } from "@/lib/env";
import { signOutFirebase } from "@/lib/firebase/client";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { OnboardingSection } from "@/components/OnboardingSection";
import { GoogleAuthModal } from "@/components/AuthAndPaymentModals";
import { ExamPrepDesk } from "@/components/ExamPrepDesk";
import { CounsellingDesk } from "@/components/CounsellingDesk";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Footer } from "@/components/Footer";
import { AiHelpChatbot } from "@/components/AiHelpChatbot";
import { LiveAlertsDrawer } from "@/components/LiveAlertsDrawer";

const DRAFT_STORAGE_KEY = "sarthi_pending_funnel_v2";
const AUTOSAVE_KEY = "sarthi_autosave_v3";

export default function AdmissionSarthiPage() {
  const [lang, setLang] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [funnelStage, setFunnelStage] = useState<"form" | "result">("form");
  const [student, setStudent] = useState<StudentProfile>(EMPTY_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [admissionResult, setAdmissionResult] =
    useState<AutoAdmissionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [authIdToken, setAuthIdToken] = useState<string | null>(null);
  const [agreedExamCodes, setAgreedExamCodes] = useState<string[]>([]);
  const [wizardStepHint, setWizardStepHint] = useState<1 | 2 | 3 | undefined>(
    undefined
  );
  const [sessionResetKey, setSessionResetKey] = useState(0);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const createEmptyProfile = (): StudentProfile => ({
    ...EMPTY_STUDENT_PROFILE,
    preferred_branches: [],
  });

  const clearAllAppStorage = () => {
    const isAppKey = (key: string) => {
      const lower = key.toLowerCase();
      return (
        lower === DRAFT_STORAGE_KEY.toLowerCase() ||
        lower === AUTOSAVE_KEY.toLowerCase() ||
        lower.includes("sarthi") ||
        lower.includes("edupath") ||
        lower.includes("admission") ||
        lower.startsWith("sb-") ||
        lower.includes("supabase") ||
        lower.includes("firebase")
      );
    };

    try {
      const localKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && isAppKey(k)) localKeys.push(k);
      }
      localKeys.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage access failures
    }

    try {
      const sessionKeys: string[] = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const k = sessionStorage.key(i);
        if (k && isAppKey(k)) sessionKeys.push(k);
      }
      sessionKeys.forEach((k) => sessionStorage.removeItem(k));
    } catch {
      // Ignore storage access failures
    }
  };

  const resetAllClientState = () => {
    setDocuments((prev) => {
      prev.forEach((d) => {
        if (d.preview_url) {
          try {
            URL.revokeObjectURL(d.preview_url);
          } catch {
            // Ignore revoke error
          }
        }
      });
      return [];
    });
    setUserEmail(null);
    setFirebaseUid(null);
    setAuthIdToken(null);
    setStudent(createEmptyProfile());
    setAdmissionResult(null);
    setAgreedExamCodes([]);
    setSubmitError(null);
    setIsSubmitting(false);
    setShowAuthModal(false);
    setWizardStepHint(1);
    setFunnelStage("form");
    setAlertsOpen(false);
    setSessionResetKey((prev) => prev + 1);
  };

  const copy = t(lang);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    try {
      const refCode = new URLSearchParams(window.location.search).get("ref");
      if (refCode) {
        setStudent((prev) => ({
          ...prev,
          partner_referral_code: refCode.toUpperCase(),
        }));
      }
      const savedRaw = localStorage.getItem(AUTOSAVE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw) as {
          student?: StudentProfile;
          agreedExamCodes?: string[];
          admissionResult?: AutoAdmissionResult | null;
          funnelStage?: "form" | "result";
        };
        if (saved.student && saved.student.full_name) {
          setStudent(saved.student);
        }
        if (Array.isArray(saved.agreedExamCodes)) {
          setAgreedExamCodes(saved.agreedExamCodes);
        }
        if (saved.admissionResult) {
          setAdmissionResult(saved.admissionResult);
          if (saved.funnelStage === "result") {
            setFunnelStage("result");
          }
        }
      }
    } catch {
      // Ignore corrupt autosave
    }
  }, []);

  useEffect(() => {
    try {
      if (student.full_name || admissionResult) {
        localStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({
            student,
            agreedExamCodes,
            admissionResult,
            funnelStage,
          })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [student, agreedExamCodes, admissionResult, funnelStage]);

  useEffect(() => {
    const restorePendingAfterOAuth = (verifiedEmail: string | null) => {
      try {
        const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          student: StudentProfile;
        };
        if (parsed?.student && verifiedEmail) {
          setStudent({
            ...parsed.student,
            email: parsed.student.email || verifiedEmail,
          });
          setShowAuthModal(false);
          setWizardStepHint(3);
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        }
      } catch {
        // Ignore corrupt session draft
      }
    };

    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) return;

    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getSession().then(({ data }) => {
        const session = data.session;
        const email = session?.user?.email ?? null;
        if (email) {
          setUserEmail(email);
          setFirebaseUid((prev) => prev ?? session?.user?.id ?? null);
          setAuthIdToken((prev) => prev ?? session?.access_token ?? null);
          setStudent((prev) => (prev.email ? prev : { ...prev, email }));
          restorePendingAfterOAuth(email);
        }
      });
    } catch {
      // Safe fallback
    }
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutFirebase();
    } catch {
      // Continue full client reset even if remote sign-out fails
    }
    try {
      const { isConfigured } = getPublicSupabaseEnv();
      if (isConfigured) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
    } catch {
      // Continue full client reset even if remote sign-out fails
    }
    clearAllAppStorage();
    resetAllClientState();
  };

  const handleUpsertDocument = (
    doc: DocumentItem,
    _profileSnapshot?: StudentProfile
  ) => {
    void _profileSnapshot;
    // Zero-Document DPDP Policy: Keep local browser preview only; never send files or metadata to server.
    setDocuments((prev) => {
      const existing = prev.find((d) => d.doc_type === doc.doc_type);
      if (existing?.preview_url && existing.preview_url !== doc.preview_url) {
        URL.revokeObjectURL(existing.preview_url);
      }
      const others = prev.filter((d) => d.doc_type !== doc.doc_type);
      return [doc, ...others];
    });
  };

  const handleRemoveDocument = (slot: DocumentItem["doc_type"]) => {
    setDocuments((prev) => {
      const existing = prev.find((d) => d.doc_type === slot);
      if (existing?.preview_url) {
        URL.revokeObjectURL(existing.preview_url);
      }
      return prev.filter((d) => d.doc_type !== slot);
    });
  };

  const triggerMilestoneAlert = async (
    milestone:
      | "Profile Activated"
      | "Exam Form Ready for Agree/Skip"
      | "Result Fetched",
    profile: StudentProfile,
    result: AutoAdmissionResult,
    details: string
  ) => {
    await fetch("/api/notifications/trigger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sarthiApplicationId: result.sarthiApplicationId,
        milestone,
        studentName: profile.full_name,
        studentEmail: profile.email,
        studentPhone: profile.phone,
        parentEmail: profile.parent_email,
        parentPhone: profile.parent_phone,
        details,
      }),
    }).catch(() => null);
  };

  const handleSubmitForm = async (
    updatedProfile: StudentProfile,
    turnstileToken?: string
  ) => {
    setStudent(updatedProfile);
    setSubmitError(null);

    // Phase 1: Require Gmail Sign-In first to save verified draft
    if (!userEmail) {
      try {
        sessionStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ student: updatedProfile })
        );
      } catch {
        // Ignore storage errors
      }
      setShowAuthModal(true);
      return;
    }

    // Phase 2: Direct Free Final Submission after Gmail Sign-In
    await executeFreeFinalSubmission(updatedProfile, turnstileToken);
  };

  const handleAuthVerified = (email: string, uid?: string, idToken?: string) => {
    setUserEmail(email);
    if (uid) setFirebaseUid(uid);
    if (idToken) setAuthIdToken(idToken);
    setStudent((prev) => (prev.email ? prev : { ...prev, email }));
    setShowAuthModal(false);
    setWizardStepHint(3);
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      localStorage.removeItem(AUTOSAVE_KEY);
    } catch {
      // Ignore
    }
  };

  // Instant 100% Free Final Submission & 4-Agent Autonomous Launch
  const executeFreeFinalSubmission = async (
    finalProfile: StudentProfile,
    turnstileToken?: string
  ) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const recommendRes = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firebase_uid: firebaseUid || finalProfile.email || "guest-session",
          email: finalProfile.email || userEmail || "",
          full_name: finalProfile.full_name,
          exam_name: "JEE Main",
          crl_rank: finalProfile.jee_main_crl_rank,
          category: finalProfile.category,
          gender: finalProfile.gender,
          home_state: finalProfile.state,
          annual_budget: finalProfile.max_annual_budget_inr ?? 200000,
          family_income: finalProfile.annual_family_income_inr ?? 450000,
          preferred_branches: finalProfile.preferred_branches,
          class_12_status: finalProfile.class_12_status,
          pcm_percent:
            finalProfile.pcm_percent ?? finalProfile.class_12_expected_percent,
          preferred_region: finalProfile.preferred_region,
          phone: finalProfile.phone,
          telegram_chat_id: finalProfile.telegram_chat_id,
          profile: finalProfile,
          docsCount: 0,
          turnstileToken,
          lang,
        }),
      }).catch(() => null);

      if (recommendRes && !recommendRes.ok) {
        const errBody = (await recommendRes.json().catch(() => ({}))) as {
          error?: string;
        };
        if (
          recommendRes.status === 400 ||
          recommendRes.status === 403 ||
          recommendRes.status === 429
        ) {
          setSubmitError(
            errBody.error ||
              (lang === "hi"
                ? "सुरक्षा सत्यापन या दर सीमा के कारण अनुरोध रोका गया। कृपया पुनः प्रयास करें।"
                : "Submission could not pass security or document validation. Please review and try again.")
          );
          return;
        }
      }

      const result: AutoAdmissionResult =
        recommendRes && recommendRes.ok
          ? ((await recommendRes.json()) as AutoAdmissionResult)
          : computeAutoAdmissionResult(finalProfile);

      setAdmissionResult(result);

      await triggerMilestoneAlert(
        "Profile Activated",
        finalProfile,
        result,
        `Profile activated under ${result.sarthiApplicationId}.`
      );

      if (result.mode === "exam_prep") {
        await triggerMilestoneAlert(
          "Exam Form Ready for Agree/Skip",
          finalProfile,
          result,
          `${result.trackedExams.length} exam application drafts prepared for Agree/Skip review.`
        );
      } else if (result.top5[0]) {
        await fetch("/api/outreach/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sarthiApplicationId: result.sarthiApplicationId,
            collegeId: result.top5[0].id,
            collegeName: result.top5[0].short_name,
            recipientEmail: result.top5[0].admission_email,
            subject: `Auto-Admission & Quota Verification (${result.sarthiApplicationId}) — ${finalProfile.full_name}`,
            body: `Verified profile submitted for ${result.top5[0].branch_name} (${result.top5[0].quota_applied}).`,
          }),
        }).catch(() => null);
      }

      void fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestone: "post_gmail_activated",
          sarthiApplicationId: result.sarthiApplicationId,
          student: finalProfile,
          documentsCount: documents.length,
        }),
      }).catch(() => null);

      setFunnelStage("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mode A -> Mode B transition once official scores are entered manually
  const handleRollResultFetched = async (
    percentile: number,
    crlRank: number,
    class12PcmPercent?: number | null
  ) => {
    const updatedProfile: StudentProfile = {
      ...student,
      jee_status: "declared",
      jee_main_percentile: percentile,
      jee_main_crl_rank: crlRank,
      ...(typeof class12PcmPercent === "number" && !Number.isNaN(class12PcmPercent)
        ? {
            class_12_status: "passed" as const,
            pcm_percent: class12PcmPercent,
          }
        : {}),
    };
    setStudent(updatedProfile);

    const newResult: AutoAdmissionResult = computeAutoAdmissionResult(
      updatedProfile
    );

    setAdmissionResult(newResult);
    await triggerMilestoneAlert(
      "Result Fetched",
      updatedProfile,
      newResult,
      `Manually entered official score: ${percentile}%ile (CRL Rank ${crlRank.toLocaleString("en-IN")}). Active Counselling Desk unlocked.`
    );
    void fetch("/api/agents/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone: "roll_number_submitted",
        sarthiApplicationId: newResult.sarthiApplicationId,
        student: updatedProfile,
        targetCode: "RESULT_SYNC",
        targetName: "Entrance Rank & Counselling Matrix",
        resultStatus: "Qualified",
        percentile,
        rank: crlRank,
      }),
    }).catch(() => null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateContactOrDocs = (
    updatedPhone: string,
    updatedParentPhone: string,
    newDoc?: DocumentItem
  ) => {
    setStudent((prev) => ({
      ...prev,
      phone: updatedPhone,
      parent_phone: updatedParentPhone,
    }));
    if (newDoc) handleUpsertDocument(newDoc);
  };

  const handleUpdateTelegramChatId = (chatId: string) => {
    setStudent((prev) => ({
      ...prev,
      telegram_chat_id: chatId,
    }));
  };

  const handleWipeData = async () => {
    const requests: Promise<unknown>[] = [
      fetch("/api/account/wipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sarthiApplicationId: admissionResult?.sarthiApplicationId,
        }),
      }),
    ];

    if (authIdToken) {
      requests.push(
        fetch("/api/student-data", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authIdToken}`,
          },
          body: JSON.stringify({
            firebase_uid: firebaseUid ?? undefined,
            sarthiApplicationId: admissionResult?.sarthiApplicationId,
          }),
        })
      );
    }

    await Promise.allSettled(requests);

    clearAllAppStorage();
    resetAllClientState();
    setWipeToast(true);
    setTimeout(() => setWipeToast(false), 4500);
  };

  const handleGoHome = () => {
    setFunnelStage("form");
    setShowAuthModal(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAlertAction = (alert: PersonalizedAlertItem) => {
    if (!admissionResult) {
      setFunnelStage("form");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (alert.id.startsWith("alert-renewal-")) {
      setFunnelStage("form");
      window.scrollTo({ top: 320, behavior: "smooth" });
      return;
    }

    setFunnelStage("result");
    if (alert.action_type === "upload_roll") {
      setTimeout(() => {
        document
          .getElementById("roll-tracker-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSyncCalendar = useCallback(
    (calendar: ExamCalendarEntry[]) => {
      setAdmissionResult((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          trackedExams: evaluateTrackedExams(student, calendar),
        };
      });
    },
    [student]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        lang={lang}
        onSelectLang={setLang}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((prev) => !prev)}
        userEmail={userEmail}
        onDemoSignIn={(email, uid, idToken) => {
          setUserEmail(email);
          if (uid) setFirebaseUid(uid);
          if (idToken) setAuthIdToken(idToken);
        }}
        onSignOut={handleSignOut}
        onGoHome={handleGoHome}
        onOpenAlerts={() => setAlertsOpen(true)}
        alertsActive={Boolean(admissionResult)}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {wipeToast && (
          <div className="mb-6 rounded-2xl border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-5 py-4 text-base font-semibold text-[#1E6B52] dark:text-emerald-300">
            {copy.footer.wipeDone}
          </div>
        )}

        {funnelStage === "form" || !admissionResult ? (
          <OnboardingSection
            key={`onboarding-${sessionResetKey}`}
            lang={lang}
            profile={student}
            documents={documents}
            userEmail={userEmail}
            isSubmitting={isSubmitting}
            submitError={submitError}
            initialStep={wizardStepHint}
            onUpsertDocument={handleUpsertDocument}
            onRemoveDocument={handleRemoveDocument}
            onSubmitForVerification={handleSubmitForm}
          />
        ) : admissionResult.mode === "exam_prep" ? (
          <ExamPrepDesk
            lang={lang}
            student={student}
            documents={documents}
            result={admissionResult}
            firebaseUid={firebaseUid}
            agreedCodes={agreedExamCodes}
            onUpdateAgreedCodes={setAgreedExamCodes}
            onUpdateTelegramChatId={handleUpdateTelegramChatId}
            onResultFetched={handleRollResultFetched}
            onBackToHome={handleGoHome}
            onWipeData={handleWipeData}
          />
        ) : (
          <CounsellingDesk
            lang={lang}
            onSelectLang={setLang}
            student={student}
            documents={documents}
            result={admissionResult}
            firebaseUid={firebaseUid}
            onUpdateContactOrDocs={handleUpdateContactOrDocs}
            onUpdateTelegramChatId={handleUpdateTelegramChatId}
            onBackToHome={handleGoHome}
            onWipeData={handleWipeData}
          />
        )}

        <FaqAccordion lang={lang} />
      </main>

      <Footer lang={lang} onWipeData={handleWipeData} />
      <LiveAlertsDrawer
        key={`alerts-${sessionResetKey}`}
        lang={lang}
        student={student}
        documents={documents}
        admissionResult={admissionResult}
        agreedExamCodes={agreedExamCodes}
        onAlertAction={handleAlertAction}
        onSyncCalendar={handleSyncCalendar}
        open={alertsOpen}
        onOpenChange={setAlertsOpen}
      />
      <AiHelpChatbot
        lang={lang}
        student={student}
        shortlistedColleges={admissionResult?.top5 ?? []}
      />

      {showAuthModal && (
        <GoogleAuthModal
          lang={lang}
          studentEmail={student.email}
          onClose={() => setShowAuthModal(false)}
          onVerifiedEmail={handleAuthVerified}
        />
      )}
    </div>
  );
}
