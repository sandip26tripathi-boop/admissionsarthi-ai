"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  FileDown,
  GraduationCap,
  Lock,
  Printer,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Language } from "@/types/edupath";

interface GuideStep {
  number: string;
  icon: typeof Lock;
  title_en: string;
  title_hi: string;
  summary_en: string;
  summary_hi: string;
  bullets_en: string[];
  bullets_hi: string[];
}

const GUIDE_STEPS: GuideStep[] = [
  {
    number: "Step 1",
    icon: Lock,
    title_en: "Google Sign-In (Secure 1-Click Login)",
    title_hi: "Step 1: लॉगिन कैसे करें (Google Sign-In)",
    summary_en:
      "Start with safe, one-click Gmail login powered by Firebase Authentication so your admission progress stays linked privately to your account.",
    summary_hi:
      "सबसे पहले ऊपर दिए गए Google (Gmail) बटन से सुरक्षित लॉगिन करें। Firebase प्रमाणीकरण के कारण आपकी प्रोफाइल और रिपोर्ट पूरी तरह सुरक्षित रहती है।",
    bullets_en: [
      "Click 'Continue with Google' in the top bar or during final submission.",
      "Zero separate passwords to remember — verified students can revisit saved choices anytime.",
    ],
    bullets_hi: [
      "ऊपर दाईं ओर 'Continue with Google' पर क्लिक करें या फॉर्म सबमिट करते समय लॉगिन करें।",
      "कोई अलग पासवर्ड बनाने की आवश्यकता नहीं है — आपका डेटा केवल आपके खाते से जुड़ा रहता है।",
    ],
  },
  {
    number: "Step 2",
    icon: UserCheck,
    title_en: "Student Profile & Requirements",
    title_hi: "Step 2: अपनी जानकारी भरें (Student Profile)",
    summary_en:
      "Enter your genuine academic and family details once carefully so our matching engine calculates accurate college cutoffs and fee waivers.",
    summary_hi:
      "एक बार अपनी सही शैक्षणिक और पारिवारिक जानकारी भरें ताकि हमारा सिस्टम आपके लिए सबसे सही कॉलेज और छात्रवृत्ति की गणना कर सके।",
    bullets_en: [
      "Select Exam Name (JEE Main / JEE Advanced / MP DTE) and enter your CRL or Category Rank (or choose Appearing/Result Awaited).",
      "Choose Category (GEN, OBC-NCL, SC, ST, EWS), Gender, Home State, Annual Family Income Slab, Annual Budget Cap, and Preferred Branches.",
    ],
    bullets_hi: [
      "परीक्षा का नाम (JEE Main / JEE Advanced / MP DTE), CRL या श्रेणी रैंक (यदि परिणाम आ चुका है), और श्रेणी (GEN/OBC-NCL/SC/ST/EWS) चुनें।",
      "लिंग (Gender), गृह राज्य, वार्षिक पारिवारिक आय, वार्षिक बजट सीमा और पसंदीदा इंजीनियरिंग ब्रांच (CSE, AI/ML, ECE आदि) चुनें।",
    ],
  },
  {
    number: "Step 3",
    icon: Sparkles,
    title_en: "Understanding Recommendations (Safe, Moderate, Dream & ROI)",
    title_hi: "Step 3: कॉलेज सुझाव कैसे समझें (Safe, Moderate, Dream व ROI)",
    summary_en:
      "Instead of overwhelming lists, your top matches are grouped into three intuitive probability tiers along with transparent Return on Investment (ROI).",
    summary_hi:
      "सैकड़ों नामों में उलझाने के बजाय हम आपके रैंक और बजट के अनुसार कॉलेजों को तीन आसान श्रेणियों और ROI अनुपात के साथ दिखाते हैं:",
    bullets_en: [
      "Safe (Green): High probability of admission based on prior closing ranks.",
      "Moderate (Amber): Realistic target colleges competitive around your rank.",
      "Dream (Indigo): Ambitious high-ranking institutes worth placing at the top of your choice list.",
      "ROI Ratio: Compares your 4-year net tuition + hostel cost against verified median placement packages (LPA).",
    ],
    bullets_hi: [
      "Safe (हरा बैज — सुरक्षित विकल्प): पिछले कट-ऑफ के अनुसार यहाँ प्रवेश मिलने की संभावना सबसे अधिक है।",
      "Moderate (पीला/एम्बर बैज — मध्यम संभावना): आपकी रैंक के आसपास मिलने वाले मजबूत विकल्प।",
      "Dream (नीला बैज — बेहतर लक्ष्य): थोड़े ऊँचे रैंक वाले शीर्ष संस्थान जिन्हें आप प्राथमिकता में ऊपर रख सकते हैं।",
      "ROI अनुपात: यह बताता है कि 4 साल की कुल फीस की तुलना में कॉलेज का औसत प्लेसमेंट पैकेज (LPA) कितना लाभदायक है।",
    ],
  },
  {
    number: "Step 4",
    icon: ShieldCheck,
    title_en: "Girls' Safety Scorecard & Official Links",
    title_hi: "Step 4: सुरक्षा स्कोर और आधिकारिक लिंक (Girls' Safety)",
    summary_en:
      "Every recommended college displays a Girls' Safety & Campus Scorecard along with direct official links so parents have complete peace of mind.",
    summary_hi:
      "हर कॉलेज कार्ड पर छात्राओं की सुरक्षा और छात्रावास की पूरी जानकारी सीधे दिखाई जाती है ताकि अभिभावक निश्चिंत होकर निर्णय ले सकें।",
    bullets_en: [
      "Safety Score (out of 5.0): Reflects hostel security, 24x7 wardens/CCTV, and campus environment.",
      "Girls' Hostel & Special Features: Highlights on-campus girls hostel availability, women-only quotas, and active Internal Complaints Committee (ICC).",
      "Always open the linked Official Website and Anti-Ragging Portal (antiragging.in) to verify current fees and rules.",
    ],
    bullets_hi: [
      "Safety Score (5.0 में से अंक): कैंपस सुरक्षा, 24x7 वार्डन/CCTV और सुरक्षित वातावरण को दर्शाता है।",
      "गर्ल्स हॉस्टल व विशेष सुविधाएँ: कैंपस में महिला छात्रावास, बस परिवहन और सक्रिय ICC सेल की जानकारी।",
      "हर कार्ड पर दिए गए 'Official Website' और 'Anti-Ragging Helpline' लिंक से अंतिम फीस और नियम अवश्य जांचें।",
    ],
  },
  {
    number: "Step 5",
    icon: Scale,
    title_en: "College Compare Tool (Side-by-Side)",
    title_hi: "Step 5: कॉलेज की तुलना (Compare Tool)",
    summary_en:
      "Undecided between two or three good colleges? Put their numbers right next to each other before locking your choice.",
    summary_hi:
      "यदि 2 या 3 अच्छे कॉलेजों में से एक को चुनना कठिन हो रहा है, तो उन्हें आमने-सामने रखकर सीधी तुलना करें:",
    bullets_en: [
      "Tick the 'Compare' checkbox on any 2 or 3 college cards.",
      "Click 'Compare' to view a clean side-by-side table of 4-Year Total Net Fees, Placement %, Median Package, ROI Ratio, Safety Score, Girls' Hostel, and Official Website.",
    ],
    bullets_hi: [
      "किसी भी 2 या 3 कॉलेज कार्ड के ऊपर दिए गए 'Compare' बॉक्स पर टिक करें।",
      "इसके बाद 'Compare' बटन दबाकर उनकी 4-वर्षीय कुल फीस, प्लेसमेंट %, पैकेज, ROI, सुरक्षा स्कोर और गर्ल्स हॉस्टल की सीधी तालिका देखें।",
    ],
  },
  {
    number: "Step 6",
    icon: Award,
    title_en: "Scholarships & Financial Aid Matching",
    title_hi: "Step 6: स्कॉलरशिप और वित्तीय सहायता",
    summary_en:
      "Don't miss government tuition waivers that drastically lower college costs. Open the 'Scholarship Matching' tab inside your dashboard.",
    summary_hi:
      "सरकारी और संस्थागत छात्रवृत्तियों से आपकी फीस बहुत कम (या शून्य) हो सकती है। डैशबोर्ड में 'Scholarship Matching' टैब खोलें।",
    bullets_en: [
      "Automatically checks eligibility for AICTE TFW, AICTE Pragati (₹50,000/yr for girls), MP MMVY, Post-Matric, and Merit Waivers using your gender, category, state, and family income.",
      "Each card shows the Provider, Benefit Amount, Application Deadline, and direct Official Scholarship Portal link.",
    ],
    bullets_hi: [
      "आपके लिंग, श्रेणी, राज्य और पारिवारिक आय के आधार पर AICTE TFW, प्रगति छात्रवृत्ति (छात्राओं को ₹50,000/वर्ष), MMVY व पोस्ट-मैट्रिक योजनाओं का मिलान होता है।",
      "हर कार्ड पर प्रदाता का नाम, मिलने वाली राशि, अंतिम तिथि और आधिकारिक आवेदन पोर्टल का सीधा लिंक मिलता है।",
    ],
  },
  {
    number: "Step 7",
    icon: FileDown,
    title_en: "Parent Mode & PDF Report Download",
    title_hi: "Step 7: अभिभावक मोड और PDF रिपोर्ट डाउनलोड",
    summary_en:
      "Share everything cleanly with family elders who prefer reading in Hindi or keeping a printed copy during counselling rounds.",
    summary_hi:
      "माता-पिता व परिवार के साथ आराम से चर्चा करने के लिए डैशबोर्ड में अभिभावक मोड और प्रिंट-फ्रेंडली PDF सुविधा दी गई है।",
    bullets_en: [
      "Use the 'Parent Mode (EN / हिंदी)' toggle in the dashboard toolbar to switch labels instantly.",
      "Click 'Download Report (PDF)' to save a clean print-formatted PDF or print out the full counseling summary.",
    ],
    bullets_hi: [
      "डैशबोर्ड के ऊपर 'Parent Mode' बटन से भाषा को तुरंत हिंदी या अंग्रेजी में बदलें।",
      "पूरी काउंसलिंग रिपोर्ट को मोबाइल में सेव करने या प्रिंट निकालने के लिए 'Download Report (PDF)' बटन दबाएँ।",
    ],
  },
  {
    number: "Step 8",
    icon: Bell,
    title_en: "Free Email & Telegram Alerts Setup",
    title_hi: "Step 8: मुफ़्त ईमेल और Telegram अलर्ट कैसे चालू करें",
    summary_en:
      "Stay ahead of exam deadlines, admit cards, and counselling updates automatically without checking websites every day.",
    summary_hi:
      "परीक्षा की अंतिम तिथि, एडमिट कार्ड या काउंसलिंग का कोई अपडेट न छूटे, इसके लिए मुफ़्त ईमेल और Telegram अलर्ट चालू करें:",
    bullets_en: [
      "Automatic Email Alerts: Every time you generate and save a counseling report, a formatted summary is automatically emailed to your registered Gmail.",
      "Telegram Step A: Open Telegram, search for our AdmissionSarthi bot, and tap 'Start'.",
      "Telegram Step B: Message @userinfobot on Telegram to copy your numeric Chat ID.",
      "Telegram Step C: Paste your numeric Chat ID into 'Free Telegram Alerts' in Dashboard Settings and click 'Send Test Alert' to verify delivery immediately.",
    ],
    bullets_hi: [
      "स्वचालित ईमेल अलर्ट: जब भी आप रिपोर्ट सेव करते हैं, आपकी रजिस्टर्ड Gmail पर तुरंत सारांश ईमेल भेज दिया जाता है।",
      "Telegram चरण 1: Telegram ऐप खोलें, हमारे AdmissionSarthi बॉट को खोजें और 'Start' दबाएँ।",
      "Telegram चरण 2: Telegram पर '@userinfobot' को मैसेज करें और वहां से अपना अंकों वाला (Numeric) Chat ID कॉपी करें।",
      "Telegram चरण 3: डैशबोर्ड की Telegram सेटिंग में अपना Chat ID डालें और 'Send Test Alert' बटन दबाकर तुरंत जांचें।",
    ],
  },
  {
    number: "Step 9",
    icon: Trash2,
    title_en: 'Privacy & "Delete My Data" Control',
    title_hi: 'Step 9: डेटा सुरक्षा और "Delete My Data" विकल्प',
    summary_en:
      "You always own your personal records. Once admission is finalized (or anytime you choose), erase everything permanently with one click.",
    summary_hi:
      "आपका डेटा पूरी तरह आपके नियंत्रण में है। एडमिशन पूरा होने के बाद या जब भी आप चाहें, आप एक क्लिक में अपना सारा डेटा स्थायी रूप से मिटा सकते हैं।",
    bullets_en: [
      "Click 'Delete My Data' in the top dashboard controls or footer.",
      "Confirm deletion to permanently wipe your saved student profile, uploaded document metadata, and saved counseling reports from our Supabase database and browser storage.",
    ],
    bullets_hi: [
      "डैशबोर्ड या फुटर में दिए गए लाल 'Delete My Data' बटन पर क्लिक करें।",
      "पुष्टि (Confirm) करते ही आपकी प्रोफाइल, रिपोर्ट और सभी सहेजे गए रिकॉर्ड हमारे सर्वर (Supabase) से स्थायी रूप से डिलीट हो जाएंगे।",
    ],
  },
];

export function UserGuideView() {
  const [lang, setLang] = useState<Language>("en");

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#2C1810] dark:bg-[#140D0A] dark:text-[#F6F1E7]">
      {/* Sticky Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E5D9C5] bg-[#FFFDF9]/95 backdrop-blur-md dark:border-[#3A251B] dark:bg-[#140D0A]/95">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl font-bold text-[#2C1810] hover:opacity-85 dark:text-[#FFFDF9]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2C1810] text-[#B47B2B] ring-1 ring-[#B47B2B]/50">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg">AdmissionSarthi AI</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Switcher */}
            <div
              className="inline-flex rounded-xl border border-[#E5D9C5] bg-[#F6F1E7] p-1 dark:border-[#3A251B] dark:bg-[#221611]"
              role="group"
              aria-label="Guide Language Switcher"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`min-h-[36px] rounded-lg px-3.5 py-1 text-sm font-bold transition ${
                  lang === "en"
                    ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`min-h-[36px] rounded-lg px-3.5 py-1 text-sm font-bold transition ${
                  lang === "hi"
                    ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                    : "text-[#2C1810]/75 hover:text-[#2C1810] dark:text-[#F6F1E7]/75"
                }`}
              >
                हिंदी
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1E6B52]/50 bg-[#1E6B52]/10 px-3.5 py-1.5 text-sm font-bold text-[#1E6B52] hover:bg-[#1E6B52]/20 dark:text-emerald-300"
            >
              <Printer className="h-4 w-4" />
              <span>
                {lang === "hi"
                  ? "गाइड प्रिंट / PDF सेव करें"
                  : "Print / Save Guide as PDF"}
              </span>
            </button>

            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2C1810] px-4 py-1.5 text-sm font-bold text-[#FFFDF9] hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{lang === "hi" ? "मुख्य पेज पर लौटें" : "Back to App"}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Intro */}
        <section className="rounded-3xl border border-[#B47B2B]/50 bg-[#2C1810] p-6 text-[#FFFDF9] shadow-lg sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B47B2B]/60 bg-[#3D2217] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#D4A359]">
            <BookOpen className="h-4 w-4" />
            <span>
              {lang === "hi"
                ? "सरल उपयोगकर्ता गाइड (छात्र एवं अभिभावक)"
                : "Step-by-Step User Manual (Students & Parents)"}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold leading-tight sm:text-4xl">
            {lang === "hi"
              ? "AdmissionSarthi AI का उपयोग कैसे करें — पूरी 9-चरणीय गाइड"
              : "How to Use AdmissionSarthi AI — Complete 9-Step Guide"}
          </h1>

          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#F6F1E7]/90">
            {lang === "hi"
              ? "यह गाइड कक्षा 12वीं के छात्रों और उनके अभिभावकों के लिए सरल भाषा में बनाई गई है, ताकि आप सुरक्षित लॉगिन से लेकर सही कॉलेज चुनाव, स्कॉलरशिप मिलान, मुफ़्त Telegram अलर्ट और डेटा सुरक्षा तक हर सुविधा का पूरा लाभ उठा सकें।"
              : "Written warmly for Class 12 students and parents — follow these 9 simple steps to sign in safely, understand Safe/Moderate/Dream college picks, compare ROI and Girls' Safety scores, unlock scholarships, enable free Telegram alerts, and stay in complete control of your data."}
          </p>
        </section>

        {/* Quick Telegram Highlight Banner */}
        <section className="mt-6 rounded-2xl border border-[#1E6B52]/40 bg-[#FFFDF9] p-5 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Send className="mt-0.5 h-5 w-5 shrink-0 text-[#1E6B52]" />
              <div>
                <p className="text-sm font-extrabold text-[#1E6B52] dark:text-emerald-300">
                  {lang === "hi"
                    ? "त्वरित टिप: मुफ़्त Telegram अलर्ट 30 सेकंड में चालू करें"
                    : "Quick Tip: Enable Free Telegram Alerts in 30 Seconds"}
                </p>
                <p className="mt-0.5 text-sm text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
                  {lang === "hi"
                    ? "1) Telegram पर हमारे बॉट को Start करें → 2) @userinfobot से अपना अंकों वाला Chat ID लें → 3) डैशबोर्ड में डालें और 'Send Test Alert' दबाएँ।"
                    : "1) Press Start on our Telegram bot → 2) Get your numeric Chat ID from @userinfobot → 3) Paste it into Dashboard Settings and click 'Send Test Alert'."}
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="no-print inline-flex min-h-[40px] items-center rounded-xl border border-[#1E6B52] px-4 py-1.5 text-xs font-bold text-[#1E6B52] hover:bg-[#1E6B52] hover:text-white dark:text-emerald-300"
            >
              {lang === "hi" ? "डैशबोर्ड खोलें →" : "Open App →"}
            </Link>
          </div>
        </section>

        {/* 9 Step Cards */}
        <section className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {GUIDE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="flex flex-col justify-between rounded-3xl border border-[#E5D9C5] bg-[#FFFDF9] p-6 shadow-sm dark:border-[#3A251B] dark:bg-[#221611]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2C1810] px-3 py-1 text-xs font-extrabold text-[#D4A359] dark:bg-[#B47B2B] dark:text-[#140D0A]">
                      {step.number}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6F1E7] text-[#B47B2B] dark:bg-[#140D0A]">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <h2 className="mt-3.5 text-lg font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                    {lang === "hi" ? step.title_hi : step.title_en}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-[#2C1810]/85 dark:text-[#F6F1E7]/85">
                    {lang === "hi" ? step.summary_hi : step.summary_en}
                  </p>

                  <ul className="mt-3.5 space-y-2 border-t border-[#E5D9C5] pt-3.5 text-sm text-[#2C1810]/90 dark:border-[#3A251B] dark:text-[#F6F1E7]/90">
                    {(lang === "hi" ? step.bullets_hi : step.bullets_en).map(
                      (item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1E6B52]" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        {/* Important Disclaimer Box */}
        <section className="mt-8 rounded-3xl border-2 border-[#C8A97E] bg-[#EFE6D5] p-6 shadow-sm dark:border-[#C8A97E]/40 dark:bg-[#1A100C]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#8A5A19] dark:text-[#D4A359]" />
            <div>
              <h2 className="text-base font-extrabold text-[#2C1810] dark:text-[#FFFDF9]">
                {lang === "hi"
                  ? "महत्वपूर्ण अस्वीकरण (Important Disclaimer — कृपया ध्यान से पढ़ें)"
                  : "Important Disclaimer (Please Read Carefully)"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2C1810]/90 dark:text-[#F6F1E7]/90">
                {lang === "hi"
                  ? "AdmissionSarthi AI में दिखाए गए कॉलेज शुल्क, प्लेसमेंट आंकड़े, कट-ऑफ रैंक और सुरक्षा स्कोर पिछले वर्षों के रुझानों पर आधारित अनुमानित संदर्भ (Reference Estimates) हैं। अंतिम एडमिशन निर्णय लेने या चॉइस-फिलिंग लॉक करने से पहले कृपया हमेशा आधिकारिक काउंसलिंग पोर्टल (जैसे JoSAA, CSAB, राज्य DTE) या संबंधित कॉलेज की आधिकारिक वेबसाइट पर सभी नियम, तिथियाँ व शुल्क स्वयं सत्यापित करें।"
                  : "All college fees, placement figures, cutoff ranks, and safety scores shown in AdmissionSarthi AI are approximate reference estimates based on historical trends and public disclosures. Students and parents must always verify final fees, eligibility rules, deadlines, and cutoffs directly on official counseling portals (JoSAA, CSAB, State DTE) or the respective college's official website before making any final admission decision or locking choices."}
              </p>
            </div>
          </div>
        </section>

        {/* Bottom CTA & Attribution */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5D9C5] pt-6 text-sm text-[#2C1810]/80 dark:border-[#3A251B] dark:text-[#F6F1E7]/80">
          <p className="font-medium">
            Conceptualized &amp; Developed by Sandeep K. Tripathi (Senior Educator &amp; Researcher)
          </p>
          <div className="no-print flex items-center gap-3">
            <Link
              href="/privacy"
              className="font-semibold underline hover:text-[#B47B2B]"
            >
              Privacy (DPDP 2023)
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[42px] items-center rounded-xl bg-[#1E6B52] px-5 py-2 font-bold text-white hover:bg-[#185641]"
            >
              {lang === "hi"
                ? "अपनी काउंसलिंग शुरू करें →"
                : "Start Your Counseling →"}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
