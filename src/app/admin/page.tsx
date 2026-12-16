"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Database,
  FileCheck2,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ExamCalendarEntry } from "@/types/edupath";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const ADMIN_EMAIL = "ask.sandeepktripathi@gmail.com";

interface AdminStatsPayload {
  totalActiveStudents: number;
  verifiedDocuments: number;
  automatedAlertsSent: number;
  agentExecutionsCount: number;
}

interface InfraHealthPayload {
  redisEnabled: boolean;
  pgBouncerEnabled: boolean;
  aiKeyPoolSize: number;
}

export default function AdminOwnerPanelPage() {
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [stats, setStats] = useState<AdminStatsPayload>({
    totalActiveStudents: 0,
    verifiedDocuments: 0,
    automatedAlertsSent: 0,
    agentExecutionsCount: 0,
  });
  const [infra, setInfra] = useState<InfraHealthPayload>({
    redisEnabled: false,
    pgBouncerEnabled: false,
    aiKeyPoolSize: 0,
  });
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
        setError(
          "Access denied. Restricted strictly to ask.sandeepktripathi@gmail.com."
        );
        setAuthorizedEmail(null);
        return;
      }
      const data = (await res.json()) as {
        stats: AdminStatsPayload;
        infra: InfraHealthPayload;
        calendar: ExamCalendarEntry[];
      };
      if (data.stats) setStats(data.stats);
      if (data.infra) setInfra(data.infra);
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
        setCalendarSavedMsg(
          `Synced ${entry.name_en} schedule & invalidated hot caches!`
        );
        setTimeout(() => setCalendarSavedMsg(null), 3500);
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
            Minimal Owner System Panel
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
        {!authorizedEmail ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-7 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
            <div className="flex items-center gap-2.5 text-[#2C1810] dark:text-[#FFFDF9]">
              <Lock className="h-5 w-5 text-[#B47B2B]" />
              <h1 className="text-xl font-bold">Protected Owner Panel</h1>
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
                {loading ? "Verifying..." : "Unlock Owner Panel"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Zero-Manual-Outreach Policy Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1E6B52] dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Zero-Manual-Outreach Architecture Active
                </span>
                <h1 className="mt-2 text-2xl font-bold">
                  Autonomous System Health &amp; Exam Calendar Sync
                </h1>
                <p className="mt-1 text-base text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
                  Authorized as <strong>{authorizedEmail}</strong>. Manual admin calling, WhatsApp broadcasts, and CSV lead exports are disabled; student data exclusively powers automated 4-agent workflows and self-service alerts.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 py-1.5 dark:border-[#3A251B] dark:bg-[#140D0A]">
                  <Database className="mr-1 inline h-3.5 w-3.5 text-[#B47B2B]" />
                  {infra.pgBouncerEnabled ? "PgBouncer Pooler" : "REST Keepalive"}
                </span>
                <span className="rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 py-1.5 dark:border-[#3A251B] dark:bg-[#140D0A]">
                  {infra.redisEnabled ? "Upstash Redis: Live" : "Cache: Memory Fallback"}
                </span>
                <span className="rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3 py-1.5 dark:border-[#3A251B] dark:bg-[#140D0A]">
                  AI Keys Loaded: {infra.aiKeyPoolSize}
                </span>
              </div>
            </div>

            {/* Read-Only Aggregate System Health Counters */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#B47B2B]">
                  <Users className="h-4 w-4" />
                  <span>Total Active Students</span>
                </div>
                <p className="mt-2 text-3xl font-black text-[#2C1810] dark:text-[#FFFDF9]">
                  {stats.totalActiveStudents.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1E6B52] dark:text-emerald-300">
                  <FileCheck2 className="h-4 w-4" />
                  <span>Verified Documents</span>
                </div>
                <p className="mt-2 text-3xl font-black text-[#2C1810] dark:text-[#FFFDF9]">
                  {stats.verifiedDocuments.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#B47B2B]">
                  <BellRing className="h-4 w-4" />
                  <span>Automated Alerts Sent</span>
                </div>
                <p className="mt-2 text-3xl font-black text-[#2C1810] dark:text-[#FFFDF9]">
                  {stats.automatedAlertsSent.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1E6B52] dark:text-emerald-300">
                  <Activity className="h-4 w-4" />
                  <span>Agent Pipeline Handoffs</span>
                </div>
                <p className="mt-2 text-3xl font-black text-[#2C1810] dark:text-[#FFFDF9]">
                  {stats.agentExecutionsCount.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Exam & Counselling Deadline Calendar Sync */}
            <div className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <CalendarClock className="h-5 w-5 text-[#B47B2B]" />
                  <span>Exam &amp; Counselling Master Calendar Sync</span>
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
                      <label className="block text-xs opacity-70">
                        Exam / Round Date
                      </label>
                      <input
                        type="date"
                        value={item.exam_date}
                        onChange={(e) =>
                          setCalendar((prev) =>
                            prev.map((c) =>
                              c.id === item.id
                                ? { ...c, exam_date: e.target.value }
                                : c
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[#E5D9C5] bg-white px-2.5 py-1.5 text-sm dark:border-[#3A251B] dark:bg-[#221611]"
                      />
                    </div>
                    <div className="lg:col-span-3">
                      <label className="block text-xs opacity-70">
                        Cut-off / Round Note
                      </label>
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
                        {savingExamId === item.id ? "Syncing..." : "Update & Sync"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
