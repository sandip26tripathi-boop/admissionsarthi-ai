"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  Download,
  PlusCircle,
  Users,
} from "lucide-react";
import { Category, Gender, IncomeSlab } from "@/types/edupath";

interface PartnerRow {
  sarthiApplicationId: string;
  fullName: string;
  email: string;
  category: string;
  quotas: string[];
  topMatch: string;
}

export default function PartnerWorkspacePage() {
  const [partnerCode, setPartnerCode] = useState("MP-SCHOOL-101");
  const [copiedLink, setCopiedLink] = useState(false);
  const [students, setStudents] = useState<PartnerRow[]>([]);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<Category>("GEN");
  const [gender, setGender] = useState<Gender>("Female");
  const [incomeSlab, setIncomeSlab] = useState<IncomeSlab>("2_5L_5L");
  const [branch, setBranch] = useState("CSE");
  const [jeeRank, setJeeRank] = useState("");

  const referralUrl = `https://admissionsarthi-ai.vercel.app/?ref=${encodeURIComponent(
    partnerCode.trim().toUpperCase() || "PARTNER"
  )}`;

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/partner/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerCode,
          fullName,
          email,
          phone,
          state: "Madhya Pradesh",
          category,
          gender,
          incomeSlab,
          preferredBranch: branch,
          jeeRank: jeeRank ? Number(jeeRank) : null,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          sarthiApplicationId: string;
          topMatch: string;
          quotas: string[];
        };
        setStudents((prev) => [
          {
            sarthiApplicationId: data.sarthiApplicationId,
            fullName,
            email,
            category,
            quotas: data.quotas,
            topMatch: data.topMatch,
          },
          ...prev,
        ]);
        setFullName("");
        setEmail("");
        setPhone("");
        setJeeRank("");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportBatch = () => {
    const csv = [
      "Sarthi ID,Student Name,Email,Category,Unlocked Quotas,Status / Match",
      ...students.map(
        (s) =>
          `${s.sarthiApplicationId},"${s.fullName}",${s.email},${s.category},"${s.quotas.join(
            "; "
          )}","${s.topMatch}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Partner_Batch_${partnerCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      <header className="border-b border-[#E5D9C5] bg-[#FFFDF9] dark:border-[#3A251B] dark:bg-[#221611]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-bold hover:text-[#B47B2B]"
          >
            <ArrowLeft className="h-4 w-4 text-[#B47B2B]" />
            <span>Back to AdmissionSarthi AI</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B47B2B]">
            <Building2 className="h-4 w-4" />
            B2B School &amp; Counsellor Partner Desk
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#B47B2B]/50 bg-[#2C1810] p-6 text-[#FFFDF9] sm:p-8">
          <h1 className="text-2xl font-bold sm:text-3xl">
            School Principal &amp; Career Counsellor Partner Workspace
          </h1>
          <p className="mt-2 max-w-3xl text-base text-[#F6F1E7]/85">
            Register multiple Class 12 PCM students under one School / Guidance Centre code, auto-check TFW/MMVY/Pragati eligibility, and track batch admissions.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={partnerCode}
              onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
              aria-label="Partner Referral Code"
              className="min-h-[46px] rounded-xl border border-[#B47B2B]/60 bg-[#140D0A] px-4 font-mono text-sm font-bold text-[#D4A359]"
            />
            <div className="flex flex-1 items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs sm:text-sm">
              <span className="truncate font-mono">{referralUrl}</span>
              <button
                type="button"
                onClick={handleCopyReferral}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#B47B2B] px-3 py-1.5 text-xs font-bold text-[#140D0A]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? "Copied!" : "Copy Referral Link"}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <PlusCircle className="h-5 w-5 text-[#B47B2B]" />
              <span>Add Student to Partner Batch</span>
            </h2>
            {students.length > 0 && (
              <button
                type="button"
                onClick={handleExportBatch}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#1E6B52] px-4 py-2 text-sm font-bold text-white"
              >
                <Download className="h-4 w-4" />
                <span>Export Batch CSV</span>
              </button>
            )}
          </div>

          <form
            onSubmit={handleAddStudent}
            className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-4"
          >
            <input
              type="text"
              required
              placeholder="Student Full Name *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            />
            <input
              type="email"
              required
              placeholder="Student Email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            />
            <input
              type="tel"
              placeholder="Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            />
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            >
              <option value="Female">Female (Sakhi Shield)</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            >
              <option value="GEN">GEN</option>
              <option value="OBC-NCL">OBC-NCL</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="EWS">EWS</option>
            </select>

            <select
              value={incomeSlab}
              onChange={(e) => setIncomeSlab(e.target.value as IncomeSlab)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            >
              <option value="0_1L">₹0 – ₹1L Income</option>
              <option value="1L_2_5L">₹1L – ₹2.5L Income</option>
              <option value="2_5L_5L">₹2.5L – ₹5L Income</option>
              <option value="5L_8L">₹5L – ₹8L Income</option>
              <option value="ABOVE_8L">Above ₹8L</option>
            </select>

            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            >
              <option value="CSE">CSE</option>
              <option value="AI_ML">AI &amp; ML</option>
              <option value="ECE">ECE</option>
              <option value="IT">IT</option>
            </select>

            <input
              type="number"
              placeholder="JEE Rank (Optional)"
              value={jeeRank}
              onChange={(e) => setJeeRank(e.target.value)}
              className="min-h-[46px] rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] px-3.5 text-sm dark:border-[#3A251B] dark:bg-[#140D0A]"
            />

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] rounded-xl bg-[#2C1810] px-5 py-2 text-sm font-bold text-[#FFFDF9] hover:bg-[#3E2318] sm:col-span-4"
            >
              {saving ? "Evaluating & Saving..." : "Evaluate Scholarship & Add Student"}
            </button>
          </form>
        </section>

        <section className="overflow-x-auto rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 dark:border-[#3A251B] dark:bg-[#221611]">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Users className="h-5 w-5 text-[#B47B2B]" />
            <span>Registered Partner Cohort ({students.length})</span>
          </h2>
          {students.length === 0 ? (
            <p className="text-sm text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
              No students added in this session yet. Add students above or share your Partner Referral URL.
            </p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5D9C5] text-xs uppercase text-[#B47B2B]">
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 pr-3">Student</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Unlocked Quotas</th>
                  <th className="py-2.5">Top Status / Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5D9C5]/60">
                {students.map((st) => (
                  <tr key={st.sarthiApplicationId}>
                    <td className="py-3 pr-3 font-mono text-xs font-bold">
                      {st.sarthiApplicationId}
                    </td>
                    <td className="py-3 pr-3 font-semibold">
                      {st.fullName}
                      <div className="text-xs opacity-70">{st.email}</div>
                    </td>
                    <td className="py-3 pr-3">{st.category}</td>
                    <td className="py-3 pr-3 text-xs">{st.quotas.join(", ")}</td>
                    <td className="py-3 font-bold text-[#1E6B52]">{st.topMatch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
