"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  FileDown,
  Rocket,
  Scale,
  Share2,
  UserCheck,
} from "lucide-react";
import {
  AgentPipelineState,
  CollegeMatch,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import {
  INITIAL_AGENTS,
  INITIAL_DOCUMENTS,
  INITIAL_EXAMS,
  INITIAL_STUDENT_PROFILE,
} from "@/lib/mock-data";
import { computeTop5Matches } from "@/lib/match-engine";
import { downloadCounselingRoadmapPdf } from "@/lib/pdf-generator";
import { t } from "@/lib/i18n";
import { NoticeTicker } from "@/components/NoticeTicker";
import { Navbar } from "@/components/Navbar";
import { AgentPipelineBar } from "@/components/AgentPipelineBar";
import { ProfileForm } from "@/components/ProfileForm";
import { DocumentVault } from "@/components/DocumentVault";
import { AdmissionActionDesk } from "@/components/AdmissionActionDesk";
import { CollegeComparator } from "@/components/CollegeComparator";
import { ExamRadar } from "@/components/ExamRadar";
import { PlacementLaunchpad } from "@/components/PlacementLaunchpad";
import { PricingSection } from "@/components/PricingSection";
import { Footer } from "@/components/Footer";

type DashboardTab = "profile" | "desk" | "compare" | "exams" | "launchpad";

export default function AdmissionSarthiDashboard() {
  const [lang, setLang] = useState<Language>("hi");
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("profile");
  const [student, setStudent] = useState<StudentProfile>(INITIAL_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [top5Colleges, setTop5Colleges] = useState<CollegeMatch[]>(() =>
    computeTop5Matches(INITIAL_STUDENT_PROFILE)
  );
  const [agents, setAgents] = useState<AgentPipelineState[]>(INITIAL_AGENTS);
  const [isRunningAgents, setIsRunningAgents] = useState(false);
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [wipeToast, setWipeToast] = useState(false);

  const copy = t(lang);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  const confirmedCollege =
    top5Colleges.find((c) => c.outreach_status === "confirmed") ?? null;

  const completionPct = Math.min(
    100,
    Math.round(
      (student.full_name ? 25 : 0) +
        (student.pcm_percent > 0 ? 25 : 0) +
        (student.jee_main_crl_rank > 0 ? 25 : 0) +
        (documents.length >= 2 ? 25 : documents.length * 10)
    )
  );

  const runMatchAndLockEngine = async (targetProfile: StudentProfile) => {
    setIsRunningAgents(true);
    setAgents((prev) => prev.map((a) => ({ ...a, status: "running" })));

    try {
      const res = await fetch("/api/agents/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: targetProfile }),
      });

      const lockedMatches = res.ok
        ? ((await res.json()) as { top5: CollegeMatch[] }).top5
        : computeTop5Matches(targetProfile);

      setTop5Colleges(lockedMatches);
      setAgents((prev) =>
        prev.map((a) => ({
          ...a,
          status: "completed",
          summary_en:
            a.id === "agent_3_college_roi"
              ? `Locked Top 5 (Best ROI: ${lockedMatches[0]?.short_name ?? "Ready"})`
              : a.summary_en,
          summary_hi:
            a.id === "agent_3_college_roi"
              ? `Top 5 लॉक (${lockedMatches[0]?.short_name ?? "तैयार"})`
              : a.summary_hi,
          summary_bho:
            a.id === "agent_3_college_roi"
              ? `Top 5 लॉक (${lockedMatches[0]?.short_name ?? "तैयार"})`
              : a.summary_bho,
        }))
      );
    } finally {
      setIsRunningAgents(false);
    }
  };

  const handleSaveProfile = async (updated: StudentProfile) => {
    setStudent(updated);
    await runMatchAndLockEngine(updated);
    setActiveTab("desk");
  };

  const handleSyncExtractedToProfile = async (pcm?: number, income?: number) => {
    const updated: StudentProfile = {
      ...student,
      pcm_percent: pcm ?? student.pcm_percent,
      annual_family_income_inr: income ?? student.annual_family_income_inr,
    };
    setStudent(updated);
    await runMatchAndLockEngine(updated);
  };

  const handleSendOutreach = async (
    collegeId: string,
    subject: string,
    body: string
  ) => {
    const target = top5Colleges.find((c) => c.id === collegeId);
    if (!target) return;

    await fetch("/api/outreach/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collegeId,
        recipientEmail: target.admission_email,
        subject,
        body,
      }),
    });

    setTop5Colleges((prev) =>
      prev.map((c) =>
        c.id === collegeId
          ? { ...c, outreach_status: "sent", outreach_subject: subject, outreach_body: body }
          : c
      )
    );
    setAgents((prev) =>
      prev.map((a) =>
        a.id === "agent_4_outreach"
          ? {
              ...a,
              status: "completed",
              summary_en: `Email sent to ${target.short_name}`,
              summary_hi: `${target.short_name} को ईमेल भेजा गया`,
              summary_bho: `${target.short_name} के ईमेल भेजल गइल`,
            }
          : a
      )
    );
  };

  const handleSimulateOffer = (collegeId: string) => {
    setTop5Colleges((prev) =>
      prev.map((c) =>
        c.id === collegeId
          ? {
              ...c,
              outreach_status: "provisional_offer",
              provisional_offer_code: `OFFER-${c.branch_code}-2027`,
              reply_summary_en: `CLC / TFW Seat Hold Valid 72 hrs — Bring DigiLocker Originals`,
              reply_summary_hi: `CLC / TFW सीट होल्ड 72 घंटे मान्य — मूल दस्तावेज़ लाएं`,
              reply_summary_bho: `CLC / TFW सीट होल्ड 72 घंटा खातिर पक्का बा`,
            }
          : c
      )
    );
  };

  const handleConfirmSeat = (collegeId: string) => {
    setTop5Colleges((prev) =>
      prev.map((c) =>
        c.id === collegeId
          ? { ...c, outreach_status: "confirmed" }
          : c.outreach_status === "confirmed"
          ? { ...c, outreach_status: "provisional_offer" }
          : c
      )
    );
    setAgents((prev) =>
      prev.map((a) =>
        a.id === "agent_5_advisor"
          ? {
              ...a,
              status: "completed",
              summary_en: "Seat confirmed! 4-yr Placement Launchpad unlocked",
              summary_hi: "सीट पक्की! 4-वर्षीय प्लेसमेंट लॉन्चपैड अनलॉक",
              summary_bho: "सीट पक्का! 4-साल प्लेसमेंट लॉन्चपैड खुल गइल",
            }
          : a
      )
    );
    setActiveTab("launchpad");
  };

  const handleWipeAllData = async () => {
    await fetch("/api/account/wipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const blankProfile: StudentProfile = {
      ...INITIAL_STUDENT_PROFILE,
      full_name: "",
      phone: "",
      email: "",
      district: "",
      class_10_percent: 0,
      class_12_expected_percent: 0,
      pcm_percent: 0,
      jee_main_percentile: 0,
      jee_main_crl_rank: 100000,
    };
    setStudent(blankProfile);
    setDocuments([]);
    setTop5Colleges(computeTop5Matches(blankProfile));
    setShowWipeModal(false);
    setWipeToast(true);
    setTimeout(() => setWipeToast(false), 4000);
  };

  const handleShareWhatsapp = () => {
    const topNames = top5Colleges
      .slice(0, 3)
      .map(
        (c, i) =>
          `${i + 1}. ${c.short_name} (${c.branch_code}) - Fee ₹${c.effective_annual_fee_inr.toLocaleString("en-IN")}, Median ₹${c.nirf_median_package_lpa} LPA, Chance ${c.match_probability_pct}%`
      )
      .join("\n");
    const message = `AdmissionSarthi AI Roadmap for ${student.full_name || "Student"}:\nPCM: ${student.pcm_percent}% | JEE Rank: ${student.jee_main_crl_rank}\n\nTop Matched Colleges:\n${topNames}\n\nExplore: https://admissionsarthi-ai.vercel.app`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const navTabs: { id: DashboardTab; label: string; icon: React.ReactNode }[] = [
    { id: "profile", label: copy.tabs.profile, icon: <UserCheck className="h-4 w-4" /> },
    { id: "desk", label: copy.tabs.desk, icon: <Building2 className="h-4 w-4" /> },
    { id: "compare", label: copy.tabs.compare, icon: <Scale className="h-4 w-4" /> },
    { id: "exams", label: copy.tabs.exams, icon: <CalendarClock className="h-4 w-4" /> },
    { id: "launchpad", label: copy.tabs.launchpad, icon: <Rocket className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <NoticeTicker lang={lang} />

      <Navbar
        lang={lang}
        onSelectLang={setLang}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((prev) => !prev)}
        completionPct={completionPct}
        isRunningAgents={isRunningAgents}
        onRunAgents={() => runMatchAndLockEngine(student)}
        onOpenWipeModal={() => setShowWipeModal(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {wipeToast && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            {copy.wipeDoneToast}
          </div>
        )}

        <AgentPipelineBar lang={lang} agents={agents} />

        {/* Navigation Tabs + Parent Report Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex max-w-full gap-2 overflow-x-auto pb-1">
            {navTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-slate-900 text-white shadow-sm dark:bg-blue-600"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCounselingRoadmapPdf(student, top5Colleges)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <FileDown className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>{copy.downloadReportBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Share2 className="h-4 w-4" />
              <span>{copy.shareWhatsappBtn}</span>
            </button>
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === "profile" && (
          <div className="space-y-5">
            <ProfileForm lang={lang} profile={student} onSave={handleSaveProfile} />
            <DocumentVault
              lang={lang}
              studentName={student.full_name}
              documents={documents}
              onAddDocument={(doc) => setDocuments((prev) => [doc, ...prev])}
              onSyncExtractedToProfile={handleSyncExtractedToProfile}
            />
          </div>
        )}

        {activeTab === "desk" && (
          <AdmissionActionDesk
            lang={lang}
            student={student}
            colleges={top5Colleges}
            onSendOutreach={handleSendOutreach}
            onSimulateOffer={handleSimulateOffer}
            onConfirmSeat={handleConfirmSeat}
          />
        )}

        {activeTab === "compare" && (
          <CollegeComparator lang={lang} colleges={top5Colleges} />
        )}

        {activeTab === "exams" && <ExamRadar lang={lang} exams={INITIAL_EXAMS} />}

        {activeTab === "launchpad" && (
          <PlacementLaunchpad
            lang={lang}
            confirmedCollege={confirmedCollege}
            onGoToDesk={() => setActiveTab("desk")}
          />
        )}

        <PricingSection lang={lang} />
      </main>

      <Footer lang={lang} />

      {/* One-Click Wipe Confirmation Modal */}
      {showWipeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl dark:border-rose-900 dark:bg-slate-900">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-base font-bold">{copy.wipeModalTitle}</h3>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              {copy.wipeModalDesc}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowWipeModal(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                {copy.wipeCancelBtn}
              </button>
              <button
                type="button"
                onClick={handleWipeAllData}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {copy.wipeConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
