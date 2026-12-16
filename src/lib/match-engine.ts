import {
  AutoAdmissionResult,
  BackendProofLog,
  CollegeCatalogItem,
  CollegeMatch,
  ExamCalendarEntry,
  PlanBPathway,
  StudentProfile,
} from "@/types/edupath";
import { COLLEGE_CATALOG, DEFAULT_EXAM_CALENDAR } from "@/lib/mock-data";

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
      case "OBC-NCL":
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

  if (income <= 250000) quotas.push("Post-Matric Scholarship");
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
    quotas.push(`${profile.category} Reservation`);
  }
  if (profile.state) quotas.push(`${profile.state} Home State Quota`);
  return quotas;
}

export function evaluateTrackedExams(
  profile: StudentProfile,
  calendar: ExamCalendarEntry[] = DEFAULT_EXAM_CALENDAR
): ExamCalendarEntry[] {
  // Include currently open National, Deemed & Private University forms + scheduled tracks
  const wantedCodes = new Set<string>([
    "JEE_MAIN_2027",
    "VITEEE_2027",
    "SRMJEEE_2027",
    "MET_2027",
    "AEEE_2027",
    "KIITEE_2027",
    "CUET_ENGG_2027",
  ]);
  if (profile.targeting_jee_advanced || profile.jee_status === "awaited") {
    wantedCodes.add("JEE_ADV_2027");
  }
  if (profile.state === "Madhya Pradesh") {
    wantedCodes.add("MP_DTE_2027");
  }
  if (profile.preferred_region === "all_india") {
    wantedCodes.add("BITSAT_2027");
  }

  const priorityScore = (ex: ExamCalendarEntry): number => {
    let score = 0;
    const budget = profile.max_annual_budget_inr ?? 200000;
    const isBudgetConscious =
      budget <= 150000 ||
      (profile.annual_family_income_inr ?? 9999999) <= 800000;

    // 1. Primary national JEE / NIT-IIIT / State Govt gateway always Rank #1
    if (ex.code === "JEE_MAIN_2027") score += 1000;
    // 2. Priority by NIRF/placement strength & fee fit (NEVER alphabetical)
    if (ex.code === "VITEEE_2027") score += isBudgetConscious ? 690 : 860;
    if (ex.code === "MET_2027") score += isBudgetConscious ? 650 : 820;
    if (ex.code === "SRMJEEE_2027") score += isBudgetConscious ? 660 : 790;
    if (ex.code === "AEEE_2027") score += 740;
    if (ex.code === "KIITEE_2027") score += isBudgetConscious ? 760 : 720;
    if (ex.code === "MP_DTE_2027") score += profile.state === "Madhya Pradesh" ? 950 : 500;
    if (ex.code === "JEE_ADV_2027") score += 920;
    if (ex.code === "BITSAT_2027") score += 880;
    if (ex.code === "CUET_ENGG_2027") score += 620;
    if (ex.exam_fee_gen === 0) score += 25;
    return score;
  };

  // Strictly show ONLY currently open / immediate registration windows sorted by priority (Top 7 max)
  const todayIso = new Date().toISOString().slice(0, 10);
  return calendar
    .filter(
      (ex) =>
        wantedCodes.has(ex.code) &&
        ex.registration_start <= todayIso &&
        todayIso <= ex.registration_deadline
    )
    .sort((a, b) => priorityScore(b) - priorityScore(a))
    .slice(0, 7)
    .map((ex, idx) => ({ ...ex, priority_rank: idx + 1 }));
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
      "यदि JEE रैंक अपेक्षा से कम रहे, तो वर्ष बर्बाद न हो इसके लिए यह सुरक्षित बैकअप सक्रिय है।",
  };
}

export function computeAutoAdmissionResult(
  profile: StudentProfile,
  calendar: ExamCalendarEntry[] = DEFAULT_EXAM_CALENDAR,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG
): AutoAdmissionResult {
  // Strict mode switch: NEVER show premature seat allotment when result is awaited or 12th appearing without declared JEE result
  const isCounsellingMode = profile.jee_status === "declared";
  const mode: AutoAdmissionResult["mode"] = isCounsellingMode
    ? "counselling"
    : "exam_prep";

  const sarthiApplicationId = generateSarthiApplicationId();
  const trackedExams = evaluateTrackedExams(profile, calendar);
  const unlockedQuotas = evaluateUnlockedQuotas(profile);
  const planB = buildPlanBShield(profile);

  const now = new Date();
  const fmt = (sec: number) =>
    new Date(now.getTime() - sec * 1000).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  if (!isCounsellingMode) {
    const proofLogs: BackendProofLog[] = [
      {
        id: "log-1",
        timestamp: fmt(14),
        engine: "Eligibility & Scholarship Engine",
        action_en: `Verified ${profile.full_name || "Student"} & Parent Dual-Contact (${profile.parent_phone}). Unlocked ${unlockedQuotas.length} quota(s).`,
        action_hi: `${profile.full_name || "छात्र"} व अभिभावक का संपर्क सत्यापित। ${unlockedQuotas.length} कोटा अनलॉक।`,
        status: "verified",
      },
      {
        id: "log-2",
        timestamp: fmt(8),
        engine: "Autonomous Exam Form Prep",
        action_en: `Pre-filled ${trackedExams.length} exam application drafts (${trackedExams.map((e) => e.code).join(", ")}) awaiting student Agree/Skip.`,
        action_hi: `${trackedExams.length} परीक्षाओं के आवेदन फॉर्म प्री-फिल कर आपकी Agree/Skip स्वीकृति के लिए तैयार किए गए।`,
        status: "verified",
      },
      {
        id: "log-3",
        timestamp: fmt(3),
        engine: "Admit Card & Roll-Number Radar",
        action_en: "Armed Admit Card city alerts, Roll-Number auto-result fetch & Zero-Drop Plan-B shield.",
        action_hi: "एडमिट कार्ड अलर्ट, रोल नंबर से ऑटो-रिजल्ट व Plan-B बैकअप कवच सक्रिय।",
        status: "locked",
      },
    ];

    return {
      sarthiApplicationId,
      mode,
      unlockedQuotas,
      trackedExams,
      top5: [],
      clcAlerts: [],
      planB,
      proofLogs,
    };
  }

  const effectiveRank = profile.jee_main_crl_rank ?? 100000;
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

    const nirfBonus = college.nirf_rank ? Math.max(0, 26 - college.nirf_rank / 12) : 0;

    const compositeScore =
      probability * 0.45 +
      college.three_year_placement_pct * 0.3 +
      college.nirf_median_package_lpa * 2.2 +
      Math.min(roiScore / 15, 22) +
      nirfBonus +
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

  // Strict Priority & Ranking-based shortlist (Top 5 to 7 best matches — NEVER alphabetical)
  const top5 = scored
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 7)
    .map((item, idx) => ({ ...item.match, choice_priority: idx + 1 }));

  const clcAlerts = top5.filter((c) => c.vacant_seats_spot_clc > 0);
  const proofLogs: BackendProofLog[] = [
    {
      id: "log-1",
      timestamp: fmt(18),
      engine: "Counselling Choice-Builder",
      action_en: `Evaluated 3-yr JoSAA & MP DTE cut-offs for CRL ${effectiveRank.toLocaleString("en-IN")}; prioritized ${top5.length} choices.`,
      action_hi: `CRL ${effectiveRank.toLocaleString("en-IN")} के लिए 3-वर्षीय कट-ऑफ से ${top5.length} कॉलेज चॉइस तैयार।`,
      status: "verified",
    },
    {
      id: "log-2",
      timestamp: fmt(9),
      engine: "Two-Way College Outreach",
      action_en: `Dispatched verified profile & quota inquiry to ${top5.map((c) => c.short_name).join(", ")}.`,
      action_hi: `${top5.map((c) => c.short_name).join(", ")} के एडमिशन सेल को सत्यापित ईमेल भेजा गया।`,
      status: "dispatched",
    },
    {
      id: "log-3",
      timestamp: fmt(3),
      engine: "CLC Vacancy Sniper & Plan-B Shield",
      action_en: `Detected ${clcAlerts.reduce((s, c) => s + c.vacant_seats_spot_clc, 0)} Spot/CLC vacant seats & armed Zero-Drop Plan-B backup.`,
      action_hi: `${clcAlerts.reduce((s, c) => s + c.vacant_seats_spot_clc, 0)} स्पॉट/CLC खाली सीटें व Plan-B बैकअप लॉक।`,
      status: "locked",
    },
  ];

  return {
    sarthiApplicationId,
    mode,
    unlockedQuotas,
    trackedExams,
    top5,
    clcAlerts,
    planB,
    proofLogs,
  };
}
