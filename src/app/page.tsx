"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AutoAdmissionResult,
  DocumentItem,
  ExamCalendarEntry,
  Language,
  PaymentReceiptRecord,
  PersonalizedAlertItem,
  StudentProfile,
} from "@/types/edupath";
import { EMPTY_STUDENT_PROFILE } from "@/lib/mock-data";
import {
  computeAutoAdmissionResult,
  evaluateTrackedExams,
} from "@/lib/match-engine";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { OnboardingSection } from "@/components/OnboardingSection";
import {
  GoogleAuthModal,
  PaymentGatewayModal,
} from "@/components/AuthAndPaymentModals";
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
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [agreedExamCodes, setAgreedExamCodes] = useState<string[]>([]);
  const [wizardStepHint, setWizardStepHint] = useState<1 | 2 | 3 | undefined>(
    undefined
  );
  const [draftApplicationId, setDraftApplicationId] = useState<string>(
    `SARTHI-${new Date().getFullYear() + 1}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceiptRecord | null>(
    null
  );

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
  }, []);

  const handleSignOut = async () => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (isConfigured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    setUserEmail(null);
  };

  const handleUpsertDocument = (doc: DocumentItem) => {
    setDocuments((prev) => {
      const existing = prev.find((d) => d.doc_type === doc.doc_type);
      if (existing?.preview_url && existing.preview_url !== doc.preview_url) {
        URL.revokeObjectURL(existing.preview_url);
      }
      const others = prev.filter((d) => d.doc_type !== doc.doc_type);
      return [doc, ...others];
    });

    void fetch("/api/agents/orchestrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone: "document_uploaded",
        sarthiApplicationId:
          admissionResult?.sarthiApplicationId ?? "SARTHI-DRAFT",
        student,
        document: doc,
      }),
    }).catch(() => null);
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

  const handleSubmitForm = async (updatedProfile: StudentProfile) => {
    setStudent(updatedProfile);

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

    // Phase 2: Signed in with Gmail -> Open Pre-Submission ₹299 Activation/Payment Modal
    setShowPaymentModal(true);
  };

  const handleAuthVerified = (email: string) => {
    setUserEmail(email);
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

  // Phase 3: Triggered ONLY after Preview Activation or Live Payment succeeds
  const handlePaymentComplete = async (receipt?: PaymentReceiptRecord) => {
    if (receipt) setPaymentReceipt(receipt);
    setShowPaymentModal(false);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/agents/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: student,
          docsCount: Math.max(
            documents.length,
            student.digilocker_fetched ? 1 : 0
          ),
        }),
      });

      const result: AutoAdmissionResult = res.ok
        ? ((await res.json()) as AutoAdmissionResult)
        : computeAutoAdmissionResult(student);

      setAdmissionResult(result);

      await triggerMilestoneAlert(
        "Profile Activated",
        student,
        result,
        `Profile activated under ${result.sarthiApplicationId}.`
      );

      if (result.mode === "exam_prep") {
        await triggerMilestoneAlert(
          "Exam Form Ready for Agree/Skip",
          student,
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
            subject: `Auto-Admission & Quota Verification (${result.sarthiApplicationId}) — ${student.full_name}`,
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
          student,
          documentsCount: documents.length,
        }),
      }).catch(() => null);

      setFunnelStage("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mode A -> Mode B transition once Roll-Number Result is auto-fetched
  const handleRollResultFetched = async (percentile: number, crlRank: number) => {
    const updatedProfile: StudentProfile = {
      ...student,
      jee_status: "declared",
      jee_main_percentile: percentile,
      jee_main_crl_rank: crlRank,
    };
    setStudent(updatedProfile);

    const res = await fetch("/api/agents/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile: updatedProfile,
        docsCount: documents.length,
      }),
    });

    const newResult: AutoAdmissionResult = res.ok
      ? ((await res.json()) as AutoAdmissionResult)
      : computeAutoAdmissionResult(updatedProfile);

    setAdmissionResult(newResult);
    await triggerMilestoneAlert(
      "Result Fetched",
      updatedProfile,
      newResult,
      `Fetched score: ${percentile}%ile (CRL Rank ${crlRank.toLocaleString("en-IN")}). Active Counselling Desk unlocked.`
    );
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

  const handleWipeData = async () => {
    await fetch("/api/account/wipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sarthiApplicationId: admissionResult?.sarthiApplicationId,
      }),
    });

    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      localStorage.removeItem(AUTOSAVE_KEY);
    } catch {
      // Ignore
    }
    setStudent(EMPTY_STUDENT_PROFILE);
    setDocuments([]);
    setAdmissionResult(null);
    setAgreedExamCodes([]);
    setPaymentReceipt(null);
    setWizardStepHint(1);
    setDraftApplicationId(
      `SARTHI-${new Date().getFullYear() + 1}-${Math.floor(1000 + Math.random() * 9000)}`
    );
    setFunnelStage("form");
    setShowAuthModal(false);
    setShowPaymentModal(false);
    setWipeToast(true);
    setTimeout(() => setWipeToast(false), 4500);
  };

  const handleGoHome = () => {
    setFunnelStage("form");
    setShowAuthModal(false);
    setShowPaymentModal(false);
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
        onDemoSignIn={(email) => setUserEmail(email)}
        onSignOut={handleSignOut}
        onGoHome={handleGoHome}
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
            userEmail={userEmail}
            isSubmitting={isSubmitting}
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
            agreedCodes={agreedExamCodes}
            onUpdateAgreedCodes={setAgreedExamCodes}
            onResultFetched={handleRollResultFetched}
            onBackToHome={handleGoHome}
            paymentReceipt={paymentReceipt}
            onWipeData={handleWipeData}
          />
        ) : (
          <CounsellingDesk
            lang={lang}
            student={student}
            documents={documents}
            result={admissionResult}
            onUpdateContactOrDocs={handleUpdateContactOrDocs}
            onBackToHome={handleGoHome}
            paymentReceipt={paymentReceipt}
            onWipeData={handleWipeData}
          />
        )}

        <FaqAccordion lang={lang} />
      </main>

      <Footer lang={lang} onWipeData={handleWipeData} />
      <LiveAlertsDrawer
        lang={lang}
        student={student}
        documents={documents}
        admissionResult={admissionResult}
        agreedExamCodes={agreedExamCodes}
        onAlertAction={handleAlertAction}
        onSyncCalendar={handleSyncCalendar}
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

      {showPaymentModal && (
        <PaymentGatewayModal
          lang={lang}
          studentName={student.full_name}
          studentEmail={student.email || userEmail || undefined}
          student={student}
          sarthiApplicationId={
            admissionResult?.sarthiApplicationId ?? draftApplicationId
          }
          onCancel={() => setShowPaymentModal(false)}
          onPaymentComplete={handlePaymentComplete}
        />
      )}
    </div>
  );
}
