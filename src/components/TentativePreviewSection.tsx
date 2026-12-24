"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CollegeCatalogItem,
  Language,
  StudentProfile,
} from "@/types/edupath";
import { COLLEGE_CATALOG } from "@/lib/mock-data";
import { computeTentativePreviewMatches } from "@/lib/match-engine";
import { buildCollegeWhatsAppShareUrl } from "@/lib/whatsapp-share";

interface TentativePreviewSectionProps {
  lang: Language;
  student: StudentProfile;
  compact?: boolean;
  onJumpToManualEntry?: () => void;
}

const TENTATIVE_LABEL =
  "केवल अनुमानित संदर्भ (पिछले वर्ष के आँकड़े) / Tentative Reference Only (Previous-Year Data) — Not an official seat allotment.";

export function TentativePreviewSection({
  lang,
  student,
  compact = false,
  onJumpToManualEntry,
}: TentativePreviewSectionProps) {
  const [catalog, setCatalog] = useState<CollegeCatalogItem[]>(COLLEGE_CATALOG);
  const [catalogSource, setCatalogSource] = useState<
    "supabase_live" | "catalog_fallback" | "loading"
  >("loading");
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>("ALL");

  useEffect(() => {
    let active = true;
    fetch("/api/colleges")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            colleges?: CollegeCatalogItem[];
            source?: "supabase_live" | "catalog_fallback";
          } | null
        ) => {
          if (!active) return;
          if (data?.colleges && data.colleges.length > 0) {
            setCatalog(data.colleges);
            setCatalogSource(data.source ?? "catalog_fallback");
          } else {
            setCatalogSource("catalog_fallback");
          }
        }
      )
      .catch(() => {
        if (active) setCatalogSource("catalog_fallback");
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCatalog = useMemo(() => {
    if (selectedBranchFilter === "ALL") return catalog;
    const byBranch = catalog.filter(
      (c) => c.branch_code.toUpperCase() === selectedBranchFilter.toUpperCase()
    );
    return byBranch.length > 0 ? byBranch : catalog;
  }, [catalog, selectedBranchFilter]);

  const { matches, estimatedRank, basisPercent } = useMemo(
    () =>
      computeTentativePreviewMatches(
        student,
        filteredCatalog,
        compact ? 4 : 6
      ),
    [student, filteredCatalog, compact]
  );

  const availableBranches = useMemo(() => {
    const preferred = student.preferred_branches.filter(Boolean);
    return preferred.length > 0 ? preferred : ["CSE", "AI_ML", "IT", "ECE"];
  }, [student.preferred_branches]);

  const budgetDisplay = student.max_annual_budget_inr
    ? `₹${student.max_annual_budget_inr.toLocaleString("en-IN")}/yr`
    : lang === "hi"
    ? "बजट चुनें"
    : "Any Budget";

  return (
    <section
      id="stage-3-tentative-preview"
      className={`rounded-3xl border-2 border-[#B47B2B]/55 bg-[#FFFDF9] shadow-md dark:border-[#B47B2B]/45 dark:bg-[#221611] ${
        compact ? "p-4 sm:p-5" : "p-6 sm:p-8"
      }`}
    >
      {/* Header + Unlocked Badge */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E6B52] px-3 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "hi"
                ? "चरण 3 • अनुमानित प्रीव्यू खुला (Exploration Unlocked)"
                : "Stage 3 • Tentative Cutoff Preview Unlocked"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B47B2B]/60 bg-[#F6F1E7] px-3 py-1 text-xs font-bold text-[#8A5A19] dark:bg-[#140D0A] dark:text-[#D4A359]">
              <Lock className="h-3 w-3" />
              {lang === "hi"
                ? "अंतिम सीट लॉक: स्कोर आने तक बंद"
                : "Official Seat Lock: Disabled until Score Entry"}
            </span>
          </div>

          <h2
            className={`mt-3 font-bold text-[#2C1810] dark:text-[#FFFDF9] ${
              compact ? "text-lg" : "text-xl sm:text-2xl"
            }`}
          >
            {lang === "hi"
              ? "अनुमानित / पिछले वर्ष के कट-ऑफ का प्रीव्यू (Tentative Cutoff Preview)"
              : "Tentative / Previous-Year Cutoff Preview"}
          </h2>

          <p className="mt-1.5 text-sm leading-relaxed text-[#2C1810]/80 dark:text-[#F6F1E7]/80">
            {lang === "hi"
              ? `आपके संभावित 12वीं PCM % (${basisPercent}%), बजट (${budgetDisplay}), श्रेणी (${
                  student.category || "GEN"
                }), व गृह राज्य (${
                  student.state || "All India"
                }) के आधार पर पिछले वर्ष के कट-ऑफ से तुलना:`
              : `Exploring previous-year cutoff references using your expected Class 12 PCM % (${basisPercent}%), budget (${budgetDisplay}), category (${
                  student.category || "GEN"
                }), and region (${
                  student.preferred_region === "home_state"
                    ? `${student.state || "Home State"}`
                    : "All India"
                }).`}
          </p>
        </div>

        {onJumpToManualEntry && (
          <button
            type="button"
            onClick={onJumpToManualEntry}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#2C1810] px-4 py-2 text-xs font-bold text-[#FFFDF9] transition hover:bg-[#3E2318] dark:bg-[#B47B2B] dark:text-[#140D0A]"
          >
            <span>
              {lang === "hi"
                ? "परिणाम आ गया? स्कोर दर्ज करें →"
                : "Result Out? Enter Score Manually →"}
            </span>
          </button>
        )}
      </div>

      {/* Prominent Dual-Safety + Tentative Reference Banner (EN & HI) */}
      <div className="mt-4 space-y-2 rounded-2xl border border-amber-400/80 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100 sm:text-[13px]">
        <div className="flex items-start gap-2.5 font-bold">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <span>{TENTATIVE_LABEL}</span>
        </div>
        <div className="flex items-start gap-2.5 font-medium opacity-90">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B52] dark:text-emerald-300" />
          <span>
            {lang === "hi"
              ? "सुरक्षा और सत्यापन जांच: आधिकारिक परीक्षा परिणाम (पर्सेंटाइल / CRL रैंक / 12वीं PCM %) दर्ज करने तक 'अंतिम सीट आवंटन / आधिकारिक चॉइस लॉकिंग' सुरक्षित रूप से बंद रहती है। यह सूची केवल प्रारंभिक कॉलेज खोज के लिए है (अनुमानित रैंक आधार: ~" +
                estimatedRank.toLocaleString("en-IN") +
                ")।"
              : "Dual-Safety Admission Shield: Final Seat Allotment and Official Choice Locking remain disabled until you manually enter your declared official exam score (Percentile / CRL Rank / Class 12 %). This preview is purely for exploration using an indicative reference rank (~" +
                estimatedRank.toLocaleString("en-IN") +
                ")."}
          </span>
        </div>
      </div>

      {/* Branch Filter Row + Live Source Indicator */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedBranchFilter("ALL")}
            className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition ${
              selectedBranchFilter === "ALL"
                ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
            }`}
          >
            {lang === "hi" ? "सभी ब्रांच" : "All Branches"}
          </button>
          {availableBranches.map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setSelectedBranchFilter(br)}
              className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition ${
                selectedBranchFilter === br
                  ? "bg-[#2C1810] text-[#FFFDF9] dark:bg-[#B47B2B] dark:text-[#140D0A]"
                  : "border border-[#E5D9C5] bg-[#F6F1E7] text-[#2C1810] dark:border-[#3A251B] dark:bg-[#140D0A] dark:text-[#F6F1E7]"
              }`}
            >
              {br.replace("_", "/")}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2C1810]/65 dark:text-[#F6F1E7]/65">
          {catalogSource === "loading" ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>
                {lang === "hi"
                  ? "कॉलेज कट-ऑफ लोड हो रहे हैं..."
                  : "Loading previous-year cutoffs..."}
              </span>
            </>
          ) : (
            <>
              <Info className="h-3 w-3 text-[#B47B2B]" />
              <span>
                {catalogSource === "supabase_live"
                  ? "Source: Live Colleges & Cutoffs DB"
                  : "Source: Verified Cutoff Reference Catalog"}
              </span>
            </>
          )}
        </span>
      </div>

      {/* Unlocked Tentative Preview Cards */}
      <div
        className={`mt-4 grid grid-cols-1 gap-4 ${
          compact ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {matches.map((college) => {
          const fitBadgeCls =
            college.fit_category === "Safe"
              ? "bg-[#1E6B52]/15 text-[#1E6B52] dark:text-emerald-300"
              : college.fit_category === "Moderate"
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
              : "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200";

          return (
            <article
              key={`preview-${college.id}`}
              className="flex flex-col justify-between rounded-2xl border border-[#E5D9C5] bg-[#F6F1E7]/65 p-4 dark:border-[#3A251B] dark:bg-[#140D0A]/80"
            >
              <div>
                {/* Mandatory Bilingual Label on Every Preview Card */}
                <p className="mb-2.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold leading-snug text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  {TENTATIVE_LABEL}
                </p>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold leading-snug text-[#2C1810] dark:text-[#FFFDF9]">
                      {college.short_name}
                    </h3>
                    <p className="text-xs font-medium text-[#2C1810]/70 dark:text-[#F6F1E7]/70">
                      {college.city}, {college.state} • {college.branch_name}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${fitBadgeCls}`}
                  >
                    {college.fit_category} ({lang === "hi" ? "अनुमानित" : "Est."})
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-[#FFFDF9] p-2.5 dark:bg-[#221611]">
                    <span className="block text-[10px] opacity-65">
                      {lang === "hi"
                        ? "पिछले वर्ष क्लोजिंग रैंक"
                        : "Prev-Yr Closing Rank"}
                    </span>
                    <span className="font-bold">
                      ~{college.closing_rank_applicable.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FFFDF9] p-2.5 dark:bg-[#221611]">
                    <span className="block text-[10px] opacity-65">
                      {lang === "hi"
                        ? "अनुमानित नेट वार्षिक फीस"
                        : "Est. Net Annual Fee"}
                    </span>
                    <span className="font-bold text-[#1E6B52] dark:text-emerald-300">
                      ₹{college.effective_annual_fee_inr.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FFFDF9] p-2.5 dark:bg-[#221611]">
                    <span className="block text-[10px] opacity-65">
                      {lang === "hi" ? "NIRF मीडियन पैकेज" : "NIRF Median Pkg"}
                    </span>
                    <span className="font-bold">
                      ₹{college.nirf_median_package_lpa} LPA
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FFFDF9] p-2.5 dark:bg-[#221611]">
                    <span className="block text-[10px] opacity-65">
                      {lang === "hi" ? "सुरक्षा स्कोर" : "Safety Score"}
                    </span>
                    <span className="font-bold">
                      {college.safety_score.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 text-[11px] font-semibold text-[#1E6B52] dark:text-emerald-300">
                  {college.quota_applied}
                </p>
              </div>

              <div className="mt-3 flex flex-col gap-2 border-t border-[#E5D9C5] pt-3 dark:border-[#3A251B]">
                <a
                  href={college.official_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#B47B2B]/60 bg-[#FFFDF9] px-3 py-1.5 text-xs font-bold text-[#2C1810] transition hover:bg-[#E5D9C5]/40 dark:border-[#3A251B] dark:bg-[#221611] dark:text-[#D4A359]"
                >
                  <span>
                    {lang === "hi"
                      ? "आधिकारिक वेबसाइट देखें"
                      : "Verify on Official Website"}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <a
                  href={buildCollegeWhatsAppShareUrl(college, lang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#1E6B52]/50 bg-[#1E6B52]/10 px-3 py-1.5 text-xs font-bold text-[#1E6B52] transition hover:bg-[#1E6B52]/20 dark:border-emerald-700/60 dark:text-emerald-300"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === "hi"
                      ? "WhatsApp पर शेयर करें"
                      : "Share on WhatsApp"}
                  </span>
                </a>

                <button
                  type="button"
                  disabled
                  title={
                    lang === "hi"
                      ? "आधिकारिक परीक्षा स्कोर दर्ज करने के बाद ही सीट लॉक अनलॉक होगा।"
                      : "Official Choice Locking & Seat Allotment remain disabled until official results are entered."
                  }
                  className="inline-flex min-h-[36px] w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-[#E5D9C5] bg-[#E5D9C5]/50 px-3 py-1.5 text-[11px] font-bold text-[#2C1810]/55 dark:border-[#3A251B] dark:bg-[#221611]/60 dark:text-[#F6F1E7]/45"
                >
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>
                    {lang === "hi"
                      ? "सीट लॉक / आवंटन (परिणाम तक बंद)"
                      : "Seat Lock / Allotment (Locked until Result)"}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
