"use client";

import { CheckCircle2, Lock, Sparkles } from "lucide-react";
import { Language } from "@/types/edupath";
import { getPublicPaymentConfig } from "@/lib/env";

interface PricingSectionProps {
  lang: Language;
  onSelectPlan?: (planName: string, amountInr: number) => void;
}

export function PricingSection({ lang, onSelectPlan }: PricingSectionProps) {
  const { enablePayment } = getPublicPaymentConfig();

  const tiers = [
    {
      id: "free",
      name: lang === "hi" ? "फ्री स्टार्टर (Free Starter)" : "Free Starter",
      price: "₹0",
      amount: 0,
      badge: lang === "hi" ? "हमेशा निःशुल्क" : "Free Forever",
      features:
        lang === "hi"
          ? [
              "3-चरणीय स्मार्ट छात्र प्रोफाइल",
              "TFW, MMVY व सखी छात्रवृत्ति रडार",
              "शीर्ष 3 प्राथमिकता-रैंकिंग कॉलेज मिलान",
            ]
          : [
              "3-Step AI-Verified Student Profile",
              "TFW, MMVY & Sakhi Scholarship Radar",
              "Top 3 Priority-Ranked College Matches",
            ],
    },
    {
      id: "pro",
      name: lang === "hi" ? "सारथी प्रो (Sarthi Pro)" : "Sarthi Pro",
      price: "₹499",
      amount: 499,
      badge: lang === "hi" ? "सबसे लोकप्रिय • वन-टाइम" : "Most Popular • One-Time",
      highlight: true,
      features:
        lang === "hi"
          ? [
              "सभी खुले परीक्षा फॉर्म व 1-क्लिक ऑटो-फिल किट",
              "कॉलेज एडमिशन ऑफिस को 2-वे छात्रवृत्ति आउटरीच",
              "रोल नंबर से लाइव रिजल्ट ट्रैकिंग व अलर्ट ड्रॉअर",
            ]
          : [
              "All Open Forms + 1-Click Auto-Fill Kit",
              "Two-Way College Scholarship Outreach Emails",
              "Live Roll-Number Result Tracking & Alerts Drawer",
            ],
    },
    {
      id: "complete",
      name:
        lang === "hi"
          ? "सारथी कम्प्लीट केयर (Complete Care)"
          : "Sarthi Complete Care",
      price: "₹999",
      amount: 999,
      badge: lang === "hi" ? "अभिभावक पसंदीदा" : "Full Counselling & Callback",
      features:
        lang === "hi"
          ? [
              "पसंदीदा चॉइस-फिलिंग शीट (PDF & CSV)",
              "अभिभावक 1-पेज निर्णय कार्ड व लोन EMI गाइड",
              "5-मिनट विशेषज्ञ सत्यापन कॉल व रिपोर्टिंग चेकलिस्ट",
            ]
          : [
              "Counselling Choice-Filling Sheet (PDF & CSV)",
              "1-Page Parent Decision Card & Loan EMI Tool",
              "5-Min Expert Verification Call & Reporting Kit",
            ],
    },
  ];

  return (
    <section className="mt-12 rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#2C1810] dark:text-[#FFFDF9] sm:text-[28px]">
            {lang === "hi" ? "पारदर्शी योजनाएं और मूल्य (Plans & Pricing)" : "Transparent Plans & Pricing"}
          </h2>
          <p className="mt-1 text-base text-[#2C1810]/75 dark:text-[#F6F1E7]/75">
            {lang === "hi"
              ? "कोई छिपा हुआ शुल्क नहीं — एक बार की सरल सहायता।"
              : "Zero hidden commissions — simple one-time support aligned with Razorpay / UPI & Auto-GST."}
          </p>
        </div>

        {!enablePayment && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E6B52]/40 bg-[#1E6B52]/10 px-4 py-1.5 text-xs font-bold text-[#1E6B52] dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            {lang === "hi"
              ? "टेस्टिंग पूर्वावलोकन: सभी Pro व Complete Care सुविधाएं अभी निःशुल्क सक्रिय"
              : "Testing Preview Active: All Pro & Complete Care Features Unlocked Free"}
          </span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        {tiers.map((tier) => (
          <div
            key={tier.id}
            className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
              tier.highlight
                ? "border-2 border-[#B47B2B] bg-[#2C1810] text-[#FFFDF9] shadow-lg"
                : "border-[#E5D9C5] bg-[#F6F1E7]/70 text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
            }`}
          >
            <div>
              <span
                className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${
                  tier.highlight
                    ? "bg-[#B47B2B] text-[#140D0A]"
                    : "bg-[#FFFDF9] text-[#B47B2B] dark:bg-[#221611]"
                }`}
              >
                {tier.badge}
              </span>
              <h3 className="mt-3 text-xl font-bold">{tier.name}</h3>
              <p className="mt-2 text-3xl font-extrabold">
                {tier.price}
                {tier.amount > 0 && (
                  <span className="ml-1.5 text-xs font-semibold opacity-75">
                    / one-time (GST Incl.)
                  </span>
                )}
              </p>

              <ul className="mt-4 space-y-2.5 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        tier.highlight ? "text-[#D4A359]" : "text-[#1E6B52]"
                      }`}
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-3">
              {tier.amount === 0 ? (
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#2C1810]/25 bg-white px-4 py-2 text-sm font-bold text-[#2C1810] hover:bg-[#F6F1E7]"
                >
                  Start Free Now
                </a>
              ) : enablePayment && onSelectPlan ? (
                <button
                  type="button"
                  onClick={() => onSelectPlan(tier.name, tier.amount)}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-[#B47B2B] text-[#140D0A] hover:bg-[#D4A359]"
                      : "bg-[#2C1810] text-[#FFFDF9] hover:bg-[#3E2318]"
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span>
                    Proceed via Razorpay / UPI ({tier.price})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 py-2 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-[#B47B2B] text-[#140D0A] hover:bg-[#D4A359]"
                      : "bg-[#2C1810] text-[#FFFDF9] hover:bg-[#3E2318]"
                  }`}
                >
                  Unlocked Free in Testing Preview
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
