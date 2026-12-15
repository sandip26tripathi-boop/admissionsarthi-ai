"use client";

import { useState } from "react";
import { Building2, CalendarClock, FolderCheck, UserCheck } from "lucide-react";
import {
  AgentPipelineState,
  CollegeMatch,
  DocumentItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import {
  INITIAL_AGENTS,
  INITIAL_COLLEGES,
  INITIAL_DOCUMENTS,
  INITIAL_EXAMS,
  INITIAL_STUDENT_PROFILE,
} from "@/lib/mock-data";
import { t } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { AgentPipelineBar } from "@/components/AgentPipelineBar";
import { ProfileForm } from "@/components/ProfileForm";
import { DocumentVault } from "@/components/DocumentVault";
import { ExamRadar } from "@/components/ExamRadar";
import { CollegeMatcher } from "@/components/CollegeMatcher";

type DashboardTab = "profile" | "vault" | "exams" | "colleges";

export default function EduPathDashboardPage() {
  const [lang, setLang] = useState<Language>("hi");
  const [activeTab, setActiveTab] = useState<DashboardTab>("profile");
  const [student, setStudent] = useState<StudentProfile>(INITIAL_STUDENT_PROFILE);
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [colleges, setColleges] = useState<CollegeMatch[]>(INITIAL_COLLEGES);
  const [agents, setAgents] = useState<AgentPipelineState[]>(INITIAL_AGENTS);
  const [isRunningAgents, setIsRunningAgents] = useState(false);

  const copy = t(lang);

  const completionPct = Math.min(
    100,
    Math.round(
      ((student.full_name ? 25 : 0) +
        (student.pcm_percent > 0 ? 25 : 0) +
        (student.jee_main_crl_rank > 0 ? 25 : 0) +
        (documents.length >= 2 ? 25 : documents.length * 10))
    )
  );

  const handleRunAgents = () => {
    setIsRunningAgents(true);
    setAgents((prev) =>
      prev.map((a) => ({
        ...a,
        status: "running",
      }))
    );

    // Step 3 backend API (/api/agents/run) will replace this client simulation
    setTimeout(() => {
      setAgents((prev) =>
        prev.map((a) => ({
          ...a,
          status: "completed",
          summary_en:
            a.id === "agent_1_eligibility"
              ? `${student.annual_family_income_inr <= 800000 ? "TFW + MMVY Eligible" : "Standard Fee"} (${student.state})`
              : a.summary_en,
          summary_hi:
            a.id === "agent_1_eligibility"
              ? `${student.annual_family_income_inr <= 800000 ? "TFW + MMVY पात्र" : "सामान्य श्रेणी"} (${student.state})`
              : a.summary_hi,
        }))
      );
      setIsRunningAgents(false);
    }, 900);
  };

  const handleSaveProfile = (updated: StudentProfile) => {
    setStudent(updated);
    handleRunAgents();
  };

  const handleAddDocument = (doc: DocumentItem) => {
    setDocuments((prev) => [doc, ...prev]);
  };

  const handleSendOutreach = (collegeId: string, subject: string, body: string) => {
    // Step 4 backend API (/api/outreach/send) will dispatch subject & body via Resend/Gmail
    void subject;
    void body;
    setColleges((prev) =>
      prev.map((c) => (c.id === collegeId ? { ...c, outreach_status: "sent" } : c))
    );
    setAgents((prev) =>
      prev.map((a) =>
        a.id === "agent_4_outreach"
          ? {
              ...a,
              status: "completed",
              summary_en: "Outreach email dispatched to admission cell",
              summary_hi: "एडमिशन सेल को ईमेल भेजा गया",
            }
          : a
      )
    );
  };

  const navTabs: { id: DashboardTab; label: string; icon: React.ReactNode }[] = [
    { id: "profile", label: copy.tabs.profile, icon: <UserCheck className="h-4 w-4" /> },
    { id: "vault", label: copy.tabs.vault, icon: <FolderCheck className="h-4 w-4" /> },
    { id: "exams", label: copy.tabs.exams, icon: <CalendarClock className="h-4 w-4" /> },
    { id: "colleges", label: copy.tabs.colleges, icon: <Building2 className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === "hi" ? "en" : "hi"))}
        completionPct={completionPct}
        isRunningAgents={isRunningAgents}
        onRunAgents={handleRunAgents}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        <AgentPipelineBar lang={lang} agents={agents} />

        <nav className="flex gap-2 overflow-x-auto pb-1">
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === "profile" && (
          <ProfileForm lang={lang} profile={student} onSave={handleSaveProfile} />
        )}
        {activeTab === "vault" && (
          <DocumentVault
            lang={lang}
            studentName={student.full_name}
            documents={documents}
            onAddDocument={handleAddDocument}
          />
        )}
        {activeTab === "exams" && <ExamRadar lang={lang} exams={INITIAL_EXAMS} />}
        {activeTab === "colleges" && (
          <CollegeMatcher
            lang={lang}
            student={student}
            colleges={colleges}
            onSendOutreach={handleSendOutreach}
          />
        )}
      </main>
    </div>
  );
}
