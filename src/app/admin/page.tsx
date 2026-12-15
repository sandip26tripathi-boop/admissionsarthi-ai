"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Lock, ShieldCheck } from "lucide-react";
import { AdminLeadRecord } from "@/types/edupath";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const ADMIN_EMAIL = "ask.sandeepktripathi@gmail.com";

export default function AdminLeadsPage() {
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [leads, setLeads] = useState<AdminLeadRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadLeads = async (emailForQuery: string) => {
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
      const data = (await res.json()) as { leads: AdminLeadRecord[] };
      setLeads(data.leads ?? []);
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
          loadLeads(data.user.email);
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
      "Email",
      "Phone",
      "DOB",
      "Gender",
      "State",
      "Category",
      "Income (INR)",
      "12th Status",
      "PCM %",
      "JEE Status",
      "JEE CRL Rank",
      "Preferred Branch",
      "Region",
      "Top Matched College",
      "Created At",
    ];
    const rows = leads.map((l) =>
      [
        l.sarthi_application_id,
        `"${l.full_name}"`,
        l.email,
        l.phone,
        l.dob,
        l.gender,
        `"${l.state}"`,
        l.category,
        l.annual_family_income_inr,
        l.class_12_status,
        l.pcm_or_expected_percent,
        l.jee_status,
        l.jee_crl_rank ?? "",
        l.preferred_branch,
        l.preferred_region,
        `"${l.top_matched_college}"`,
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
            Admin Lead Export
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
                loadLeads(emailInput.trim());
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
                {loading ? "Verifying..." : "Unlock Admin Leads"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
              <div>
                <h1 className="text-2xl font-bold">Registered Student Leads</h1>
                <p className="text-base text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                  Authorized as {authorizedEmail} • {leads.length} record(s)
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportExcelCsv}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#2C1810] px-5 py-2.5 text-base font-bold text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
              >
                <Download className="h-5 w-5" />
                <span>Export Excel / CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
              <table className="w-full min-w-[760px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[#E5D9C5] bg-[#F6F1E7] dark:border-[#3A251B] dark:bg-[#140D0A]">
                    <th className="p-4 font-bold">Sarthi ID</th>
                    <th className="p-4 font-bold">Name</th>
                    <th className="p-4 font-bold">Contact</th>
                    <th className="p-4 font-bold">State / Cat</th>
                    <th className="p-4 font-bold">12th / JEE</th>
                    <th className="p-4 font-bold">Top College</th>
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
                        <td className="p-4">
                          <div>{lead.phone}</div>
                          <div className="text-sm opacity-75">{lead.email}</div>
                        </td>
                        <td className="p-4">
                          {lead.state} • {lead.category}
                        </td>
                        <td className="p-4">
                          {lead.class_12_status} ({lead.pcm_or_expected_percent}%) •{" "}
                          {lead.jee_crl_rank ?? "Awaited"}
                        </td>
                        <td className="p-4 font-semibold text-[#1E6B52] dark:text-emerald-300">
                          {lead.top_matched_college}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
