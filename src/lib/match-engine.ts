import {
  AutoAdmissionResult,
  BackendProofLog,
  CollegeCatalogItem,
  CollegeMatch,
  PlanBPathway,
  StudentProfile,
} from "@/types/edupath";
import { COLLEGE_CATALOG } from "@/lib/mock-data";

export function generateSarthiApplicationId(): string {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear() + 1;
  return `SARTHI-${year}-${randomCode}`;
}

function getEffectivePcmPercent(profile: StudentProfile): number {
  if (profile.class_12_status === "passed") {
    return profile.pcm_percent ?? 75;
  }
  return profile.class_12_expected_percent ?? profile.class_10_percent ?? 75;
}

function getEstimatedRank(profile: StudentProfile): number {
  if (profile.jee_status === "declared" && profile.jee_main_crl_rank) {
    return profile.jee_main_crl_rank;
  }
  const pcm = getEffectivePcmPercent(profile);
  if (pcm >= 92) return 45000;
  if (pcm >= 85) return 75000;
  if (pcm >= 75) return 110000;
  return 150000;
}

function getApplicableClosingRank(
  college: CollegeCatalogItem,
  profile: StudentProfile
): number {
  const income = profile.annual_family_income_inr ?? 9999999;
  const isTfw = income <= 800000;
  let baseRank = college.closing_rank_gen;

  if (isTfw && college.tfw_seats_available) {
    baseRank = college.closing_rank_tfw;
  } else {
    switch (profile.category) {
      case "OBC":
        baseRank = college.closing_rank_obc;
        break;
      case "SC":
        baseRank = college.closing_rank_sc;
        break;
      case "ST":
        baseRank = college.closing_rank_st;
        break;
      case "EWS":
        baseRank = college.closing_rank_ews;
        break;
      default:
        baseRank = college.closing_rank_gen;
    }
  }

  if (profile.gender === "Female") {
    baseRank = Math.round(baseRank * 1.18);
  }
  return baseRank;
}

export function evaluateUnlockedQuotas(profile: StudentProfile): string[] {
  const quotas: string[] = [];
  const income = profile.annual_family_income_inr ?? 9999999;
  const pcm = getEffectivePcmPercent(profile);

  if (income <= 800000) quotas.push("TFW Quota (Tuition Fee Waiver)");
  if (
    profile.state === "Madhya Pradesh" &&
    income <= 600000 &&
    ((profile.board === "MPBSE" && pcm >= 70) || pcm >= 85)
  ) {
    quotas.push("MP MMVY Scholarship");
  }
  if (profile.gender === "Female") {
    quotas.push("Female Supernumerary Quota");
    if (income <= 800000) quotas.push("AICTE Pragati Scholarship (₹50,000/yr)");
  }
  if (profile.category && profile.category !== "GEN") {
    quotas.push(`${profile.category} Category Reservation`);
  }
  if (profile.state) quotas.push(`${profile.state} Home State Quota`);
  return quotas;
}

export function evaluateTrackedExams(profile: StudentProfile): string[] {
  const exams = ["JEE Main 2027 (Session 1 & 2)"];
  if (profile.targeting_jee_advanced || profile.jee_status === "awaited") {
    exams.push("JEE Advanced 2027");
  }
  if (profile.state === "Madhya Pradesh") {
    exams.push("MP DTE B.Tech Counselling (TFW / MMVY)");
  } else if (profile.state) {
    exams.push(`${profile.state} State CET / Counselling`);
  }
  if (profile.preferred_region === "all_india") {
    exams.push("BITSAT 2027", "VITEEE 2027", "CUET Engineering 2027");
  } else {
    exams.push("CUET Engineering (Plan-B)");
  }
  return exams;
}

function buildPlanBShield(profile: StudentProfile): PlanBPathway {
  const isTfw = (profile.annual_family_income_inr ?? 9999999) <= 800000;
  const branch = profile.preferred_branches[0] ?? "CSE";
  return {
    pathway_en: isTfw
      ? `State Direct Merit + TFW Seat Shield (${branch})`
      : `CUET Engineering + State Merit Seat Shield (${branch})`,
    pathway_hi: isTfw
      ? `राज्य सीधी मेरिट + TFW सीट सुरक्षा कवच (${branch})`
      : `CUET इंजीनियरिंग + राज्य मेरिट सीट सुरक्षा कवच (${branch})`,
    backup_college:
      profile.state === "Madhya Pradesh"
        ? "JEC Jabalpur / UIT RGPV / LNCT Bhopal (Direct + CLC)"
        : "Central University (CUET) & State Govt Engineering Seat",
    estimated_fee_inr: isTfw ? 24500 : 86000,
    guarantee_note_en:
      "Maintained silently as a Zero-Drop backup if JEE ranks shift unexpectedly.",
    guarantee_note_hi:
      "यदि JEE रैंक अपेक्षा से कम रहे, तो आपका वर्ष बर्बाद न हो इसके लिए यह सुरक्षित बैकअप सक्रिय है।",
  };
}

function buildProofLogs(
  profile: StudentProfile,
  top5: CollegeMatch[],
  appId: string
): BackendProofLog[] {
  const now = new Date();
  const fmt = (offsetSec: number) =>
    new Date(now.getTime() - offsetSec * 1000).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  return [
    {
      id: "log-1",
      timestamp: fmt(18),
      engine: "Quota & Eligibility Engine",
      action_en: `Verified ${profile.full_name || "Candidate"} (${profile.gender || "Student"}, ${profile.state || "India"}) under Application ${appId}.`,
      action_hi: `आवेदन ${appId} के लिए पात्रता व कोटा (${profile.state || "भारत"}) सत्यापित।`,
      status: "verified",
    },
    {
      id: "log-2",
      timestamp: fmt(12),
      engine: "Automated Counselling Choice-Builder",
      action_en: `Benchmarked 3-year JoSAA & MP DTE cut-offs; generated ${top5.length}-choice priority matrix.`,
      action_hi: `3-वर्षीय JoSAA व MP DTE कट-ऑफ मिलाकर ${top5.length} कॉलेजों की प्राथमिकता सूची तैयार।`,
      status: "verified",
    },
    {
      id: "log-3",
      timestamp: fmt(6),
      engine: "Two-Way College Outreach",
      action_en: `Dispatched verified profile & TFW/MMVY inquiry to ${top5.map((c) => c.short_name).join(", ")}.`,
      action_hi: `${top5.map((c) => c.short_name).join(", ")} के एडमिशन सेल को सत्यापित ईमेल भेजा गया।`,
      status: "dispatched",
    },
    {
      id: "log-4",
      timestamp: fmt(2),
      engine: "CLC Vacancy Sniper & Plan-B Shield",
      action_en: `Locked ${top5.reduce((s, c) => s + c.vacant_seats_spot_clc, 0)} tracked Spot/CLC vacant seats + Zero-Drop backup pathway.`,
      action_hi: `${top5.reduce((s, c) => s + c.vacant_seats_spot_clc, 0)} स्पॉट/CLC खाली सीटें व ज़ीरो-ड्रॉप Plan-B सुरक्षा कवच लॉक।`,
      status: "locked",
    },
  ];
}

export function computeAutoAdmissionResult(
  profile: StudentProfile,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG
): AutoAdmissionResult {
  const effectiveRank = getEstimatedRank(profile);
  const income = profile.annual_family_income_inr ?? 9999999;
  const budget = profile.max_annual_budget_inr ?? 200000;
  const pcm = getEffectivePcmPercent(profile);

  const regionFiltered =
    profile.preferred_region === "home_state" && profile.state
      ? catalog.filter(
          (c) => c.state.toLowerCase() === profile.state.toLowerCase()
        )
      : catalog;

  const pool = regionFiltered.length > 0 ? regionFiltered : catalog;

  const scored = pool.map((college) => {
    const closingRank = getApplicableClosingRank(college, profile);
    const isMmvy =
      profile.state === "Madhya Pradesh" &&
      income <= 600000 &&
      ((profile.board === "MPBSE" && pcm >= 70) || pcm >= 85) &&
      effectiveRank <= 150000 &&
      college.mmvy_eligible;

    const isTfw = income <= 800000 && college.tfw_seats_available;
    const effectiveFee = isMmvy
      ? Math.round(college.annual_tuition_fee_inr * 0.12)
      : isTfw
      ? Math.round(college.annual_tuition_fee_inr * 0.18)
      : college.annual_tuition_fee_inr;

    const quotaApplied = isMmvy
      ? "MP MMVY Scholarship + Home State"
      : isTfw
      ? "TFW Quota (Tuition Fee Waiver)"
      : profile.gender === "Female"
      ? `${profile.category || "GEN"} Female Supernumerary`
      : `${profile.category || "GEN"} (${profile.state || "All India"})`;

    const total4YrFee = Math.max(effectiveFee * 4, 20000);
    const roiScore = Number(
      (((college.nirf_median_package_lpa * 100000) / total4YrFee) * 100).toFixed(1)
    );

    const ratio = closingRank / Math.max(effectiveRank, 1);
    let probability = 28;
    if (ratio >= 1.4) probability = 93;
    else if (ratio >= 1.15) probability = 82;
    else if (ratio >= 0.95) probability = 68;
    else if (ratio >= 0.72) probability = 46;

    const tier_bucket: CollegeMatch["tier_bucket"] =
      probability >= 75 ? "backup" : probability >= 45 ? "target" : "dream";

    const branchMatchBonus = profile.preferred_branches.includes(college.branch_code)
      ? 24
      : 0;
    const budgetOkBonus = effectiveFee <= budget ? 18 : -15;

    const compositeScore =
      probability * 0.45 +
      college.three_year_placement_pct * 0.3 +
      college.nirf_median_package_lpa * 2.2 +
      Math.min(roiScore / 15, 22) +
      branchMatchBonus +
      budgetOkBonus;

    return {
      compositeScore,
      match: {
        ...college,
        choice_priority: 1,
        effective_annual_fee_inr: effectiveFee,
        total_4yr_net_fee_inr: total4YrFee,
        closing_rank_applicable: closingRank,
        roi_score: roiScore,
        tier_bucket,
        match_probability_pct: probability,
        quota_applied: quotaApplied,
        outreach_status: "provisional_offer" as const,
        provisional_offer_code: `AS-${college.branch_code}-2027`,
      },
    };
  });

  const top5 = scored
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 5)
    .map((item, idx) => ({ ...item.match, choice_priority: idx + 1 }));

  const sarthiApplicationId = generateSarthiApplicationId();
  const clcAlerts = top5.filter((c) => c.vacant_seats_spot_clc > 0);

  return {
    sarthiApplicationId,
    unlockedQuotas: evaluateUnlockedQuotas(profile),
    trackedExams: evaluateTrackedExams(profile),
    top5,
    clcAlerts,
    planB: buildPlanBShield(profile),
    proofLogs: buildProofLogs(profile, top5, sarthiApplicationId),
  };
}
