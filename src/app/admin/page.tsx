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
    <div className="min-h-screen bg-[#FAF8F5] text-[#0B192C] dark:bg-[#07111E] dark:text-[#FAF8F5]">
      <header className="border-b border-[#E6DFD3] bg-white dark:border-slate-800 dark:bg-[#0B192C]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold hover:text-[#C59B27]"
          >
            <ArrowLeft className="h-4 w-4 text-[#C59B27]" />
            <span>Back to AdmissionSarthi AI</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C59B27]">
            <ShieldCheck className="h-4 w-4" />
            Admin Lead Export
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {!authorizedEmail ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#132743]">
            <div className="flex items-center gap-2 text-[#0B192C] dark:text-white">
              <Lock className="h-5 w-5 text-[#C59B27]" />
              <h1 className="text-lg font-bold">Protected Admin Access</h1>
            </div>
            <p className="mt-2 text-xs text-[#0B192C]/70 dark:text-[#FAF8F5]/75">
              Restricted exclusively to <strong>{ADMIN_EMAIL}</strong>. Sign in with
              Google on the home page or verify your admin email below.
            </p>
            {error && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadLeads(emailInput.trim());
              }}
              className="mt-4 space-y-3"
            >
              <input
                type="email"
                required
                placeholder="Enter authorized admin email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#0B192C]"
              />
              <button
                type="submit"
                disabled={loading}
                className="min-h-[42px] w-full rounded-xl bg-[#0B192C] px-4 py-2 text-xs font-bold text-[#FAF8F5] dark:bg-[#C59B27] dark:text-[#0B192C]"
              >
                {loading ? "Verifying..." : "Unlock Admin Leads"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6DFD3] bg-white p-6 dark:border-slate-800 dark:bg-[#132743]">
              <div>
                <h1 className="text-xl font-bold">Registered Student Leads</h1>
                <p className="text-xs text-[#0B192C]/65 dark:text-[#FAF8F5]/70">
                  Authorized as {authorizedEmail} • {leads.length} record(s)
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportExcelCsv}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0B192C] px-4 py-2 text-xs font-bold text-[#FAF8F5] dark:bg-[#C59B27] dark:text-[#0B192C]"
              >
                <Download className="h-4 w-4" />
                <span>Export Excel / CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#E6DFD3] bg-white shadow-sm dark:border-slate-800 dark:bg-[#132743]">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD3] bg-[#FAF8F5] dark:border-slate-700 dark:bg-[#0B192C]">
                    <th className="p-3.5 font-bold">Sarthi ID</th>
                    <th className="p-3.5 font-bold">Name</th>
                    <th className="p-3.5 font-bold">Contact</th>
                    <th className="p-3.5 font-bold">State / Cat</th>
                    <th className="p-3.5 font-bold">12th / JEE</th>
                    <th className="p-3.5 font-bold">Top College</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3] dark:divide-slate-800">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">
                        No student submissions recorded in this session yet.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="p-3.5 font-mono font-bold">
                          {lead.sarthi_application_id}
                        </td>
                        <td className="p-3.5 font-semibold">
                          {lead.full_name} ({lead.gender})
                        </td>
                        <td className="p-3.5">
                          <div>{lead.phone}</div>
                          <div className="text-[11px] opacity-70">{lead.email}</div>
                        </td>
                        <td className="p-3.5">
                          {lead.state} • {lead.category}
                        </td>
                        <td className="p-3.5">
                          {lead.class_12_status} ({lead.pcm_or_expected_percent}%) •{" "}
                          {lead.jee_crl_rank ?? "Awaited"}
                        </td>
                        <td className="p-3.5 font-semibold text-[#C59B27]">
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
