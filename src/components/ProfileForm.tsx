"use client";

import { useState } from "react";
import { CheckCircle2, IndianRupee, Save, ShieldCheck } from "lucide-react";
import { Category, Language, StudentProfile } from "@/types/edupath";
import { t } from "@/lib/i18n";

interface ProfileFormProps {
  lang: Language;
  profile: StudentProfile;
  onSave: (updated: StudentProfile) => void;
}

const BRANCH_OPTIONS = [
  { code: "CSE", label: "CSE (Computer Science)" },
  { code: "AI_ML", label: "AI & Data Science" },
  { code: "IT", label: "Information Technology" },
  { code: "ECE", label: "Electronics (ECE)" },
  { code: "ME", label: "Mechanical (ME)" },
  { code: "CE", label: "Civil (CE)" },
];

const CATEGORIES: Category[] = ["GEN", "OBC", "SC", "ST", "EWS"];

export function ProfileForm({ lang, profile, onSave }: ProfileFormProps) {
  const copy = t(lang).profile;
  const [form, setForm] = useState<StudentProfile>(profile);
  const [savedBanner, setSavedBanner] = useState(false);

  const isTfwEligible = form.annual_family_income_inr <= 800000;

  const toggleBranch = (code: string) => {
    setForm((prev) => {
      const exists = prev.preferred_branches.includes(code);
      return {
        ...prev,
        preferred_branches: exists
          ? prev.preferred_branches.filter((b) => b !== code)
          : [...prev.preferred_branches, code],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{copy.title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
            isTfwEligible
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{isTfwEligible ? copy.tfwEligibleBadge : copy.tfwNotEligibleBadge}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.fullName}
          </label>
          <input
            type="text"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.dob}
          </label>
          <input
            type="date"
            required
            value={form.dob}
            onChange={(e) => setForm({ ...form, dob: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.state}
          </label>
          <select
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="Madhya Pradesh">Madhya Pradesh</option>
            <option value="Uttar Pradesh">Uttar Pradesh</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="Rajasthan">Rajasthan</option>
            <option value="Delhi">Delhi</option>
            <option value="Karnataka">Karnataka</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.district}
          </label>
          <input
            type="text"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.category}
          </label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.income}
          </label>
          <div className="relative">
            <IndianRupee className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="number"
              min={0}
              step={10000}
              value={form.annual_family_income_inr}
              onChange={(e) =>
                setForm({ ...form, annual_family_income_inr: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.board}
          </label>
          <select
            value={form.board}
            onChange={(e) =>
              setForm({
                ...form,
                board: e.target.value as StudentProfile["board"],
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="MPBSE">MPBSE (MP Board)</option>
            <option value="CBSE">CBSE</option>
            <option value="ICSE">ICSE</option>
            <option value="Other">Other State Board</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.class10}
          </label>
          <input
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={form.class_10_percent}
            onChange={(e) =>
              setForm({ ...form, class_10_percent: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.class12}
          </label>
          <input
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={form.class_12_expected_percent}
            onChange={(e) =>
              setForm({ ...form, class_12_expected_percent: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.pcm}
          </label>
          <input
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={form.pcm_percent}
            onChange={(e) => setForm({ ...form, pcm_percent: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.jeePercentile}
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            max={100}
            value={form.jee_main_percentile}
            onChange={(e) =>
              setForm({ ...form, jee_main_percentile: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.jeeRank}
          </label>
          <input
            type="number"
            min={1}
            value={form.jee_main_crl_rank}
            onChange={(e) =>
              setForm({ ...form, jee_main_crl_rank: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            {copy.budget}: ₹{form.max_annual_budget_inr.toLocaleString("en-IN")}
          </label>
          <input
            type="range"
            min={25000}
            max={500000}
            step={5000}
            value={form.max_annual_budget_inr}
            onChange={(e) =>
              setForm({ ...form, max_annual_budget_inr: Number(e.target.value) })
            }
            className="mt-2 w-full accent-blue-600"
          />
        </div>
      </div>

      <div className="mt-5">
        <label className="mb-2 block text-xs font-semibold text-slate-700">
          {copy.branches}
        </label>
        <div className="flex flex-wrap gap-2">
          {BRANCH_OPTIONS.map((b) => {
            const active = form.preferred_branches.includes(b.code);
            return (
              <button
                key={b.code}
                type="button"
                onClick={() => toggleBranch(b.code)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        {savedBanner ? (
          <div className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>{copy.savedToast}</span>
          </div>
        ) : (
          <div />
        )}

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Save className="h-4 w-4" />
          <span>{copy.saveBtn}</span>
        </button>
      </div>
    </form>
  );
}
