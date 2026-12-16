"use client";

import { ShieldCheck, Sparkles, Target } from "lucide-react";
import { Language, StudentProfile } from "@/types/edupath";

export function TargetScoreGoalCard({
  lang,
  student,
}: {
  lang: Language;
  student: StudentProfile;
}) {
  const cap = student.max_annual_budget_inr ?? 150000;
  const isLowCap = cap <= 150000;
  const isMidCap = cap > 150000 && cap <= 250000;

  const targetPercentile = isLowCap
    ? "93.0 – 97.5+ %ile (Top 1.5L CRL)"
    : isMidCap
    ? "88.0 – 93.0+ %ile"
    : "82.0+ %ile or 85%+ Board PCM";

  const targetPcm =
    student.board === "MPBSE" && student.state === "Madhya Pradesh"
      ? "70%+ in MPBSE 12th PCM (MMVY) / 85%+ for Private Merit"
      : "85%+ in 12th PCM (for 50–100% Merit Scholarships)";

  const budgetLabel =
    cap <= 150000
      ? lang === "hi"
        ? "₹1.5 लाख / वर्ष तक"
        : "Up to ₹1.5 Lakh / yr"
      : cap <= 250000
      ? lang === "hi"
        ? "₹1.5 – ₹2.5 लाख / वर्ष"
        : "₹1.5 – ₹2.5 Lakh / yr"
      : lang === "hi"
      ? "₹2.5 लाख / वर्ष से अधिक"
      : "Above ₹2.5 Lakh / yr";

  return (
    <section className="rounded-3xl border border-[#B47B2B]/50 bg-[#FFFDF9] p-5 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-base font-bold text-[#2C1810] dark:text-[#FFFDF9]">
          <Target className="h-5 w-5 text-[#B47B2B]" />
          <span>
            {lang === "hi"
              ? "लक्ष्य स्कोर कार्ड (Target Score Goal Card)"
              : "Target Score Goal Card (Scholarship & Budget Guard)"}
          </span>
        </div>
        <span className="rounded-full bg-[#2C1810] px-3 py-1 text-xs font-bold text-[#D4A359]">
          {lang === "hi" ? "बजट सीमा:" : "Budget Cap:"} {budgetLabel}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
        {lang === "hi"
          ? "आपके चुने गए बजट में AICTE TFW, MMVY या 50–100% मेरिट छात्रवृत्ति (उदा. Mahindra, VIT, SRM, Manipal सहित) अनलॉक करने हेतु संभावित स्कोर लक्ष्य:"
          : "Approximate score benchmark needed to unlock AICTE TFW, MMVY, or 50–100% Institutional Merit Scholarships (bringing even premier private universities within your annual budget):"}
      </p>

      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-3.5 dark:border-[#3A251B] dark:bg-[#140D0A]">
          <span className="text-xs font-semibold text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
            {lang === "hi" ? "लक्षित JEE Main पर्सेंटाइल" : "Target JEE Main Percentile"}
          </span>
          <p className="mt-0.5 text-base font-extrabold text-[#1E6B52] dark:text-emerald-300">
            {targetPercentile}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7] p-3.5 dark:border-[#3A251B] dark:bg-[#140D0A]">
          <span className="text-xs font-semibold text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
            {lang === "hi" ? "लक्षित 12वीं बोर्ड PCM %" : "Target Class 12th PCM %"}
          </span>
          <p className="mt-0.5 text-base font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
            {targetPcm}
          </p>
        </div>
      </div>
    </section>
  );
}

export function SakhiShieldBanner({
  lang,
  student,
}: {
  lang: Language;
  student: StudentProfile;
}) {
  if (student.gender !== "Female") return null;

  return (
    <section className="rounded-3xl border-2 border-[#1E6B52]/50 bg-[#1E6B52]/10 p-5 shadow-sm dark:bg-[#1E6B52]/15 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-base font-bold text-[#1E6B52] dark:text-emerald-300">
          <Sparkles className="h-5 w-5" />
          <span>
            {lang === "hi"
              ? "सखी (Sakhi) महिला इंजीनियरिंग कोटा, छात्रवृत्ति व कैंपस सुरक्षा कवच सक्रिय"
              : "Sakhi Women-in-Engineering Quota, Scholarship & Safety Shield Active"}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
          <ShieldCheck className="h-3.5 w-3.5" />
          20% Female Quota + Pragati
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs font-semibold text-[#2C1810] dark:text-[#F6F1E7] sm:grid-cols-3">
        <div className="rounded-xl border border-[#1E6B52]/25 bg-[#FFFDF9] p-3 dark:bg-[#140D0A]">
          <p className="font-bold text-[#1E6B52] dark:text-emerald-300">
            1. 20% Supernumerary Cutoff
          </p>
          <p className="mt-0.5 font-normal opacity-85">
            Female-only rank relaxation applied across NITs, IIITs &amp; State seats + IGDTUW, Banasthali &amp; Cummins tracks.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E6B52]/25 bg-[#FFFDF9] p-3 dark:bg-[#140D0A]">
          <p className="font-bold text-[#1E6B52] dark:text-emerald-300">
            2. Girl-Specific Scholarships
          </p>
          <p className="mt-0.5 font-normal opacity-85">
            AICTE Pragati (₹50k/yr),{" "}
            {student.state === "Madhya Pradesh" ? "Gaon Ki Beti / Pratibha Kiran, " : ""}
            Lila Poonawalla, Rolls-Royce Unnati &amp; Santoor.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E6B52]/25 bg-[#FFFDF9] p-3 dark:bg-[#140D0A]">
          <p className="font-bold text-[#1E6B52] dark:text-emerald-300">
            3. Verified Campus Safety Index
          </p>
          <p className="mt-0.5 font-normal opacity-85">
            Checks On-Campus Girls Hostel, 24×7 Warden/CCTV, College Bus Transport &amp; Active ICC.
          </p>
        </div>
      </div>
    </section>
  );
}
