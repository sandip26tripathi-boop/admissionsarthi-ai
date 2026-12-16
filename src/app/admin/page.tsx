"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Download,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  AdminAgentLogRecord,
  AdminLeadRecord,
  ExamCalendarEntry,
} from "@/types/edupath";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const ADMIN_EMAIL = "ask.sandeepktripathi@gmail.com";

export default function AdminLeadsPage() {
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [leads, setLeads] = useState<AdminLeadRecord[]>([]);
  const [logs, setLogs] = useState<AdminAgentLogRecord[]>([]);
  const [calendar, setCalendar] = useState<ExamCalendarEntry[]>([]);
  const [savingExamId, setSavingExamId] = useState<string | null>(null);
  const [calendarSavedMsg, setCalendarSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAdminData = async (emailForQuery: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/leads?adminEmail=${encodeURIComponent(emailForQuery)}`
      );
      if (!res.ok) {
        setError("Access denied. Restricted strictly to ask.sandeepktripathi@gmail.com.");
        setAuthorizedEmail(null);
        return;
      }
      const data = (await res.json()) as {
        leads: AdminLeadRecord[];
        logs: AdminAgentLogRecord[];
        calendar: ExamCalendarEntry[];
      };
      setLeads(data.leads ?? []);
      setLogs(data.logs ?? []);
      setCalendar(data.calendar ?? []);
      setAuthorizedEmail(emailForQuery);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const { isConfigured } = getPublicSupabaseEnv();
    if (!isConfigured) return;

    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        if (data.user?.email?.toLowerCase() === ADMIN_EMAIL) {
          loadAdminData(data.user.email);
        }
      });
    } catch {
      // Safe fallback
    }
  }, []);

  const handleExportExcelCsv = () => {
    const headers = [
      "Sarthi ID",
      "Full Name",
      "Student Email",
      "Student Phone",
      "Parent Email",
      "Parent Phone",
      "DOB",
      "Gender",
      "State",
      "Category",
      "Income (INR)",
      "12th Status",
      "PCM %",
      "JEE Status",
      "JEE CRL Rank",
      "Preferred Branches",
      "Region",
      "Mode / Top College",
      "Docs Count",
      "DPDP Consent",
      "Created At",
    ];
    const rows = leads.map((l) =>
      [
        l.sarthi_application_id,
        `"${l.full_name}"`,
        l.email,
        l.phone,
        l.parent_email,
        l.parent_phone,
        l.dob,
        l.gender,
        `"${l.state}"`,
        l.category,
        l.annual_family_income_inr,
        l.class_12_status,
        l.pcm_or_expected_percent,
        l.jee_status,
        l.jee_crl_rank ?? "",
        `"${l.preferred_branches}"`,
        l.preferred_region,
        `"${l.top_matched_college}"`,
        l.docs_count,
        l.dpdp_consent ? "Yes" : "No",
        l.created_at,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AdmissionSarthi_Leads_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveCalendarEntry = async (entry: ExamCalendarEntry) => {
    if (!authorizedEmail) return;
    setSavingExamId(entry.id);
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminEmail: authorizedEmail, entry }),
      });
      if (res.ok) {
        const data = (await res.json()) as { calendar: ExamCalendarEntry[] };
        setCalendar(data.calendar);
        setCalendarSavedMsg(`Updated ${entry.name_en} live schedule!`);
        setTimeout(() => setCalendarSavedMsg(null), 3000);
      }
    } finally {
      setSavingExamId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <header className="border-b border-[#E5D9C5] bg-[#FFFDF9] dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-semibold hover:text-[#B47B2B]"
          >
            <ArrowLeft className="h-4 w-4 text-[#B47B2B]" />
            <span>Back to AdmissionSarthi AI</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B47B2B]">
            <ShieldCheck className="h-4 w-4" />
            Admin Control Room
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
        {!authorizedEmail ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-7 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center gap-2.5 text-[#2C1810] dark:text-[#FFFDF9]">
              <Lock className="h-5 w-5 text-[#B47B2B]" />
              <h1 className="text-xl font-bold">Protected Admin Access</h1>
            </div>
            <p className="mt-2.5 text-base text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
              Restricted exclusively to <strong>{ADMIN_EMAIL}</strong>.
            </p>
            {error && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
                {error}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadAdminData(emailInput.trim());
              }}
              className="mt-5 space-y-3"
            >
              <input
                type="email"
                required
                placeholder="Enter authorized admin email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 py-2 text-base dark:border-[#3A251B] dark:bg-[#140D0A]"
              />
              <button
                type="submit"
                disabled={loading}
                className="min-h-[48px] w-full rounded-xl bg-[#2C1810] px-4 py-2 text-base font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                {loading ? "Verifying..." : "Unlock Admin Control Room"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
              <div>
                <h1 className="text-2xl font-bold">
                  Master Control Room & Lead Export
                </h1>
                <p className="text-base text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  Authorized as {authorizedEmail} • {leads.length} student(s) •{" "}
                  {logs.length} agent log(s)
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportExcelCsv}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2.5 text-base font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <Download className="h-5 w-5" />
                <span>Export to Excel / CSV</span>
              </button>
            </div>

            {/* 1. Live Students Table */}
            <div className="overflow-x-auto rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <table className="w-full min-w-[880px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#E5D9C5] bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#140D0A]">
                    <th className="p-4 font-bold">Sarthi ID</th>
                    <th className="p-4 font-bold">Student</th>
                    <th className="p-4 font-bold">Student & Parent Contact</th>
                    <th className="p-4 font-bold">State / Quota</th>
                    <th className="p-4 font-bold">Branches</th>
                    <th className="p-4 font-bold">Mode / Top Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5D9C5] dark:divide-[#3A251B]">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-[#2C1810]/60">
                        No student submissions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="p-4 font-mono font-bold">
                          {lead.sarthi_application_id}
                        </td>
                        <td className="p-4 font-semibold">
                          {lead.full_name} ({lead.gender})
                        </td>
                        <td className="p-4 text-sm">
                          <div>Student: {lead.phone}</div>
                          <div>Parent: {lead.parent_phone}</div>
                        </td>
                        <td className="p-4">
                          {lead.state} • {lead.category}
                        </td>
                        <td className="p-4">{lead.preferred_branches}</td>
                        <td className="p-4 font-semibold text-[#1E6B52] dark:text-emerald-300">
                          {lead.top_matched_college}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* 2. Exam & Counselling Master Calendar Updater */}
            <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <CalendarClock className="h-5 w-5 text-[#B47B2B]" />
                  <span>Exam & Counselling Master Calendar Updater</span>
                </h2>
                {calendarSavedMsg && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52]/10 px-3 py-1 text-sm font-semibold text-[#1E6B52]">
                    <CheckCircle2 className="h-4 w-4" />
                    {calendarSavedMsg}
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-3">
                {calendar.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-4 dark:border-[#3A251B] dark:bg-[#140D0A] lg:grid-cols-12"
                  >
                    <div className="lg:col-span-3">
                      <div className="text-sm font-bold">{item.name_en}</div>
                      <div className="text-xs opacity-70">{item.code}</div>
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-xs opacity-70">Deadline</label>
                      <input
                        type="date"
                        value={item.registration_deadline}
                        onChange={(e) =>
                          setCalendar((prev) =>
                            prev.map((c) =>
                              c.id === item.id
                                ? { ...c, registration_deadline: e.target.value }
                                : c
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[#E5D9C5] bg-white px-2.5 py-1.5 text-sm dark:border-[#3A251B] dark:bg-[#221611]"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-xs opacity-70">Exam / Round Date</label>
                      <input
                        type="date"
                        value={item.exam_date}
                        onChange={(e) =>
                          setCalendar((prev) =>
                            prev.map((c) =>
                              c.id === item.id ? { ...c, exam_date: e.target.value } : c
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[#E5D9C5] bg-white px-2.5 py-1.5 text-sm dark:border-[#3A251B] dark:bg-[#221611]"
                      />
                    </div>
                    <div className="lg:col-span-3">
                      <label className="block text-xs opacity-70">Cut-off / Round Note</label>
                      <input
                        type="text"
                        value={item.cutoff_window_note}
                        onChange={(e) =>
                          setCalendar((prev) =>
                            prev.map((c) =>
                              c.id === item.id
                                ? { ...c, cutoff_window_note: e.target.value }
                                : c
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[#E5D9C5] bg-white px-2.5 py-1.5 text-sm dark:border-[#3A251B] dark:bg-[#221611]"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <button
                        type="button"
                        disabled={savingExamId === item.id}
                        onClick={() => handleSaveCalendarEntry(item)}
                        className="min-h-[40px] w-full rounded-xl bg-[#2C1810] px-3 py-2 text-xs font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                      >
                        {savingExamId === item.id ? "Saving..." : "Update Live"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Live agent_logs Feed */}
            <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <Activity className="h-5 w-5 text-[#B47B2B]" />
                <span>Live Backend Agent Logs Feed</span>
              </h2>
              <div className="mt-4 space-y-2.5">
                {logs.length === 0 ? (
                  <p className="text-base text-[#2C1810]/60">
                    No backend logs recorded yet.
                  </p>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] px-4 py-3 text-[15px] dark:border-[#3A251B] dark:bg-[#140D0A]"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#B47B2B]">
                          [{log.sarthi_application_id}]
                        </span>{" "}
                        <strong>{log.agent_name}:</strong> {log.summary}
                      </div>
                      <span className="rounded-full bg-[#1E6B52]/15 px-3 py-0.5 text-xs font-bold uppercase text-[#1E6B52] dark:text-emerald-300">
                        {log.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
