"use client";

import React from "react";
import { CheckCircle2, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import type { Language } from "@/types/edupath";
import { getPublicPaymentConfig } from "@/lib/env";

interface PricingSectionProps {
  lang: Language;
  onActivateClick?: () => void;
}

export function PricingSection({ lang, onActivateClick }: PricingSectionProps) {
  const { enablePayment, serviceFeeInr } = getPublicPaymentConfig();

  const features =
    lang === "hi"
      ? [
          "1-क्लिक स्मार्ट फॉर्म ऑटो-फिल किट (NTA / राज्य पोर्टल)",
          "कॉलेजों को दो-तरफ़ा स्कॉलरशिप व फीस-माफ़ी ईमेल संवाद",
          "एडमिट कार्ड अलर्ट व रोल नंबर से रैंक/रिज़ल्ट सिंक",
          "रैंक-आधारित काउंसलिंग चॉइस-फिलिंग शीट (PDF / CSV)",
          "अभिभावकों के लिए 1-पेज निर्णय कार्ड (नेट फीस व प्लेसमेंट)",
          "फ़ाइनल कॉलेज रिपोर्टिंग व दस्तावेज़ चेकलिस्ट PDF",
        ]
      : [
          "1-Click Form Auto-Fill Kit for Official Exam & University Portals",
          "Two-Way Autonomous College Scholarship & Fee-Waiver Outreach",
          "Live Admit Card Radar & Roll-Number Result / Rank Sync",
          "Rank & ROI Based Counselling Choice-Filling Sheet (PDF / CSV)",
          "Parent 1-Page Decision Card (Net Payable Fee & Placement Clarity)",
          "Provisional Confirmation & Physical Reporting Checklist PDF",
        ];

  return (
    <section
      id="pricing"
      className="mt-10 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-8"
    >
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#B47B2B]/15 px-3.5 py-1.5 text-sm font-bold text-[#8A5A19] dark:text-[#D4A359]">
          <Sparkles className="h-4 w-4" />
          {lang === "hi"
            ? "सरल, पारदर्शी और एकमुश्त शुल्क"
            : "One Simple All-Inclusive Plan • Zero Hidden Charges"}
        </span>
        <h2 className="mt-3 text-2xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9] sm:text-3xl">
          {lang === "hi"
            ? "सम्पूर्ण एडमिशन सहायता — मात्र ₹" + serviceFeeInr + " एकमुश्त"
            : `All-Inclusive Complete Admission Assistance — ₹${serviceFeeInr} One-Time`}
        </h2>
        <p className="mt-2 text-base text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
          {lang === "hi"
            ? "कोई छिपा शुल्क या अलग प्लान नहीं। प्रोफाइल, दस्तावेज़ जाँच और Gmail साइन-इन पूरी तरह निःशुल्क हैं।"
            : "No multi-tier confusion or hidden charges. Profile creation, AI document verification, and Gmail Sign-In are completely free."}
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-3xl rounded-3xl border-2 border-[#B47B2B] bg-[#F6F1E7] p-6 shadow-md dark:bg-[#140D0A] sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5D9C5] pb-5 dark:border-[#3A251B] sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2C1810] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {lang === "hi" ? "पूर्ण स्वायत्त पैकेज" : "Full Autonomous Journey"}
            </span>
            <h3 className="mt-2 text-xl font-extrabold text-[#2C1810] dark:text-[#FFFDF9] sm:text-2xl">
              {lang === "hi"
                ? "AdmissionSarthi पूर्ण सहायता पास"
                : "AdmissionSarthi Complete Admission Pass"}
            </h3>
          </div>

          <div className="text-left sm:text-right">
            <div className="flex items-baseline gap-2 sm:justify-end">
              <span className="text-4xl font-black text-[#2C1810] dark:text-[#D4A359]">
                ₹{serviceFeeInr}
              </span>
              <span className="text-sm font-bold text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                {lang === "hi" ? "/ एकमुश्त (One-Time)" : "/ One-Time Only"}
              </span>
            </div>
            <p className="mt-1 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
              {!enablePayment
                ? lang === "hi"
                  ? `टेस्टिंग प्रीव्यू मोड: ₹${serviceFeeInr} शुल्क माफ़ — अभी निःशुल्क सक्रिय करें`
                  : `Testing Preview Mode: ₹${serviceFeeInr} Fee Waived — Activate Free Now`
                : lang === "hi"
                ? "UPI / Razorpay द्वारा सुरक्षित भुगतान"
                : "Instant Activation via UPI / Razorpay"}
            </p>
          </div>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {features.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-[15px] font-medium text-[#2C1810] dark:text-[#F6F1E7]"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E6B52] dark:text-emerald-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#E5D9C5] bg-[#FFFDF9] p-4 dark:border-[#3A251B] dark:bg-[#221611] sm:flex-row">
          <p className="text-sm font-medium text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
            {lang === "hi"
              ? "100% सेल्फ-सर्विस AI सहायता — बिना किसी कॉल सेंटर या एजेंट के दबाव के।"
              : "100% Self-Service AI Engine — zero human call-center spam or manual delays."}
          </p>
          {onActivateClick && (
            <button
              type="button"
              onClick={onActivateClick}
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#2C1810] px-6 py-2.5 text-[15px] font-bold text-[#FFFDF9] shadow-sm transition hover:bg-[#3F2419] dark:bg-[#B47B2B] dark:text-[#140D0A] sm:w-auto"
            >
              <span>
                {!enablePayment
                  ? lang === "hi"
                    ? "अभी निःशुल्क सक्रिय करें"
                    : "Activate Free in Preview"
                  : lang === "hi"
                  ? `₹${serviceFeeInr} के साथ शुरू करें`
                  : `Proceed (₹${serviceFeeInr} One-Time)`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
