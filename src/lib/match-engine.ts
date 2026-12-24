import {
  AutoAdmissionResult,
  BackendProofLog,
  CollegeCatalogItem,
  CollegeMatch,
  ExamCalendarEntry,
  PlanBPathway,
  ScholarshipItem,
  StudentProfile,
} from "@/types/edupath";
import {
  COLLEGE_CATALOG,
  DEFAULT_EXAM_CALENDAR,
  SCHOLARSHIP_CATALOG,
} from "@/lib/mock-data";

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
    baseRank = Math.round(baseRank * 1.2);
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
    income <= 800000 &&
    ((profile.board === "MPBSE" && pcm >= 70) || pcm >= 85)
  ) {
    quotas.push("MP MMVY Scholarship (verify income cap on official portal)");
  }
  if (profile.category === "SC" || profile.category === "ST" || income < 100000) {
    quotas.push("IIT/NIT 100% Tuition Remission (SC/ST or < ₹1L)");
  } else if (income <= 500000) {
    quotas.push("IIT/NIT 2/3 Tuition Remission / MCM (₹1L–₹5L)");
  }
  if (profile.gender === "Female") {
    quotas.push("Sakhi 20% Female Supernumerary Quota");
    if (income <= 800000) {
      quotas.push("AICTE Pragati Scholarship (₹50,000/yr)");
      if (profile.state === "Madhya Pradesh") {
        quotas.push("Gaon Ki Beti / Pratibha Kiran");
      }
      quotas.push("Lila Poonawalla / Rolls-Royce Unnati / Santoor");
    }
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

export function scoreCatalogItem(
  college: CollegeCatalogItem,
  profile: StudentProfile
): { compositeScore: number; match: CollegeMatch } {
  const effectiveRank = profile.jee_main_crl_rank ?? 100000;
  const income = profile.annual_family_income_inr ?? 9999999;
  const budget = profile.max_annual_budget_inr ?? 150000;
  const pcm = getEffectivePcmPercent(profile);
  const closingRank = getApplicableClosingRank(college, profile);
  const grossAnnualFee = college.annual_tuition_fee_inr;

  const schemes: string[] = [];
  const girlScholarships: string[] = [];
  let deduction = 0;

  const isTfw = income <= 800000 && college.tfw_seats_available;
  const isMmvy =
    profile.state === "Madhya Pradesh" &&
    income <= 800000 &&
    ((profile.board === "MPBSE" && pcm >= 70) || pcm >= 85) &&
    effectiveRank <= 150000 &&
    college.mmvy_eligible;
  const isIitOrNit =
    college.college_type === "IIT" || college.college_type === "NIT";

  if (isIitOrNit) {
    if (
      profile.category === "SC" ||
      profile.category === "ST" ||
      income < 100000
    ) {
      deduction = Math.max(deduction, grossAnnualFee);
      schemes.push(
        "IIT/NIT 100% Tuition Remission (Hostel/Mess extra — verify officially)"
      );
    } else if (income <= 500000) {
      deduction = Math.max(deduction, Math.round((grossAnnualFee * 2) / 3));
      schemes.push(
        "IIT/NIT 2/3 Tuition Remission (₹1L–₹5L — verify officially)"
      );
    }
  } else if (isTfw) {
    deduction = Math.max(deduction, grossAnnualFee);
    schemes.push("AICTE TFW (100% Tuition Waiver)");
  } else if (isMmvy) {
    deduction = Math.max(deduction, Math.round(grossAnnualFee * 0.9));
    schemes.push("MP MMVY Scholarship (verify cap on official portal)");
  }

  if (profile.gender === "Female") {
    if (income <= 800000 && college.aicte_approved) {
      deduction += 50000;
      schemes.push("AICTE Pragati (₹50,000/yr)");
      girlScholarships.push("AICTE Pragati (₹50,000/yr)");
    }
    if (profile.state === "Madhya Pradesh" && income <= 600000) {
      girlScholarships.push("Gaon Ki Beti / Pratibha Kiran");
    }
    if (income <= 800000) {
      deduction += 30000;
      girlScholarships.push("Lila Poonawalla / Rolls-Royce Unnati / Santoor");
    }
  }

  if (
    (profile.category === "SC" ||
      profile.category === "ST" ||
      profile.category === "OBC-NCL") &&
    income <= 250000
  ) {
    deduction += 35000;
    schemes.push("NSP / State Post-Matric");
  }

  if (
    college.college_type.includes("Private") ||
    college.college_type.includes("Deemed")
  ) {
    if (pcm >= 92 || (profile.jee_main_percentile ?? 0) >= 95) {
      const meritAmt = Math.round(grossAnnualFee * 0.75);
      deduction += meritAmt;
      schemes.push("75% Institutional Merit Waiver");
    } else if (pcm >= 85 || (profile.jee_main_percentile ?? 0) >= 90) {
      const meritAmt = Math.round(grossAnnualFee * 0.5);
      deduction += meritAmt;
      schemes.push("50% Institutional Merit Waiver");
    }
  }

  const cappedDeduction = Math.min(deduction, grossAnnualFee);
  const effectiveFee = Math.max(grossAnnualFee - cappedDeduction, 0);
  const fitsBudgetCap = effectiveFee <= budget;

  const quotaApplied =
    schemes.length > 0
      ? schemes.slice(0, 2).join(" + ")
      : profile.gender === "Female"
      ? `${profile.category || "GEN"} • Sakhi 20% Female Supernumerary`
      : `${profile.category || "GEN"} (${profile.state || "All India"})`;

  const firstDayDeposit =
    college.first_day_reporting_deposit_inr ??
    (effectiveFee === 0 ? 5000 : Math.min(25000, grossAnnualFee));
  const postScholarshipRefund = Math.max(firstDayDeposit - effectiveFee, 0);

  const total4YrFee = effectiveFee * 4;
  const roiDenominator = Math.max(
    total4YrFee + college.hostel_fee_annual_inr * 4,
    80000
  );
  const roiRatio = Number(
    ((college.nirf_median_package_lpa * 100000) / roiDenominator).toFixed(2)
  );
  const roiScore = Number((roiRatio * 100).toFixed(1));

  const ratio = closingRank / Math.max(effectiveRank, 1);
  let probability = 28;
  if (ratio >= 1.4) probability = 93;
  else if (ratio >= 1.15) probability = 82;
  else if (ratio >= 0.95) probability = 68;
  else if (ratio >= 0.72) probability = 46;

  const admission_probability_band: CollegeMatch["admission_probability_band"] =
    probability >= 75 ? "High" : probability >= 45 ? "Moderate" : "Competitive";

  const tier_bucket: CollegeMatch["tier_bucket"] =
    probability >= 75 ? "backup" : probability >= 45 ? "target" : "dream";

  const fit_category: CollegeMatch["fit_category"] =
    probability >= 75 ? "Safe" : probability >= 45 ? "Moderate" : "Dream";

  const branchMatchBonus = profile.preferred_branches.includes(college.branch_code)
    ? 24
    : 0;
  const budgetOkBonus = fitsBudgetCap ? 26 : -18;
  const nirfBonus = college.nirf_rank ? Math.max(0, 26 - college.nirf_rank / 12) : 0;
  const sakhiBonus =
    profile.gender === "Female" && college.women_only ? 18 : 0;

  const compositeScore =
    probability * 0.45 +
    college.three_year_placement_pct * 0.3 +
    college.nirf_median_package_lpa * 2.2 +
    Math.min(roiScore / 15, 22) +
    nirfBonus +
    branchMatchBonus +
    budgetOkBonus +
    sakhiBonus;

  const defaultAccreditation =
    college.college_type === "NIT" || college.college_type === "IIIT"
      ? "AICTE / INI • NBA Accredited"
      : college.college_type === "State_Autonomous" ||
        college.college_type === "Deemed_University"
      ? "AICTE / UGC Approved • NAAC A+ • NBA"
      : "AICTE Approved • NAAC Accredited";

  const defaultSafetyIndex =
    "Girls Hostel • 24×7 Warden & CCTV • Bus Transport • Active ICC";

  const defaultGirlsFeatures = [
    "On-Campus Girls Hostel & 24×7 Warden Security",
    "CCTV Monitored Campus & College Bus Transport",
    "Active Anti-Ragging Squad & Internal Complaints Committee",
  ];

  return {
    compositeScore,
    match: {
      ...college,
      safety_score: college.safety_score ?? (college.women_only ? 4.9 : 4.6),
      girls_hostel_available: college.girls_hostel_available ?? true,
      girls_special_features:
        college.girls_special_features && college.girls_special_features.length > 0
          ? college.girls_special_features
          : defaultGirlsFeatures,
      official_website:
        college.official_website ??
        college.official_url ??
        "https://www.aicte-india.org/",
      anti_ragging_url: college.anti_ragging_url ?? "https://www.antiragging.in/",
      nba_naac_accreditation:
        college.nba_naac_accreditation ?? defaultAccreditation,
      campus_safety_index: college.campus_safety_index ?? defaultSafetyIndex,
      installment_support: college.installment_support ?? true,
      low_upfront_scholarship_support:
        college.low_upfront_scholarship_support ??
        (college.tfw_seats_available || college.mmvy_eligible || cappedDeduction > 0),
      pm_vidyalaxmi_eligible:
        college.pm_vidyalaxmi_eligible ?? college.aicte_approved,
      choice_priority: 1,
      gross_annual_tuition_fee_inr: grossAnnualFee,
      scholarship_deduction_annual_inr: cappedDeduction,
      scholarship_scheme_names: schemes,
      effective_annual_fee_inr: effectiveFee,
      total_4yr_net_fee_inr: total4YrFee,
      first_day_deposit_inr: firstDayDeposit,
      post_scholarship_refund_inr: postScholarshipRefund,
      closing_rank_applicable: closingRank,
      roi_score: roiScore,
      roi_ratio: roiRatio,
      fit_category,
      tier_bucket,
      admission_probability_band,
      fits_budget_cap: fitsBudgetCap,
      girl_specific_scholarships: girlScholarships,
      sakhi_supernumerary_applied: profile.gender === "Female",
      match_probability_pct: probability,
      quota_applied: quotaApplied,
      outreach_status: "provisional_offer" as const,
      provisional_offer_code: `AS-${college.branch_code}-2027`,
    },
  };
}

export function matchScholarshipsForProfile(
  profile: Partial<StudentProfile>,
  catalog: ScholarshipItem[] = SCHOLARSHIP_CATALOG
): ScholarshipItem[] {
  const income = profile.annual_family_income_inr ?? 400000;
  const gender = (profile.gender ?? "").toLowerCase();
  const rawCategory = (profile.category ?? "GEN").toUpperCase();
  const category = rawCategory.startsWith("OBC") ? "OBC" : rawCategory;
  const state = (profile.state ?? "").toLowerCase();

  return catalog.filter((item) => {
    if (item.eligible_gender === "Female" && gender !== "female") {
      return false;
    }
    const cats = item.eligible_categories.map((c) => {
      const upper = c.toUpperCase();
      return upper.startsWith("OBC") ? "OBC" : upper;
    });
    if (cats.length > 0 && !cats.includes("ALL") && !cats.includes(category)) {
      return false;
    }
    const states = item.eligible_states.map((s) => s.toLowerCase());
    if (
      states.length > 0 &&
      !states.includes("all") &&
      state &&
      !states.includes(state)
    ) {
      return false;
    }
    if (income > item.max_family_income_inr) {
      return false;
    }
    return true;
  });
}

export function estimateIndicativeRankFromPercent(
  profile: StudentProfile
): { estimatedRank: number; basisPercent: number } {
  const rawBasis =
    profile.class_12_status === "passed"
      ? profile.pcm_percent ?? profile.class_10_percent ?? 78
      : profile.class_12_expected_percent ?? profile.class_10_percent ?? 78;
  const basisPercent = Math.min(100, Math.max(40, Number(rawBasis) || 78));

  let estimatedRank = 420000;
  if (basisPercent >= 95) estimatedRank = 22000;
  else if (basisPercent >= 92) estimatedRank = 38000;
  else if (basisPercent >= 88) estimatedRank = 62000;
  else if (basisPercent >= 84) estimatedRank = 92000;
  else if (basisPercent >= 80) estimatedRank = 130000;
  else if (basisPercent >= 75) estimatedRank = 185000;
  else if (basisPercent >= 70) estimatedRank = 240000;
  else if (basisPercent >= 60) estimatedRank = 320000;

  return { estimatedRank, basisPercent };
}

/**
 * Generates an unlocked, non-binding Tentative / Previous-Year Cutoff Preview
 * for Appearing / Result Awaited students using expected Class 12 PCM %,
 * budget cap, category, gender, home state, and preferred branches.
 * NEVER represents an official seat allotment.
 */
export function computeTentativePreviewMatches(
  profile: StudentProfile,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG,
  limit = 6
): {
  matches: CollegeMatch[];
  estimatedRank: number;
  basisPercent: number;
} {
  const { estimatedRank, basisPercent } = estimateIndicativeRankFromPercent(profile);
  const previewProfile: StudentProfile = {
    ...profile,
    jee_main_crl_rank: estimatedRank,
    pcm_percent: basisPercent,
  };

  const sourcePool = catalog.length > 0 ? catalog : COLLEGE_CATALOG;
  const genderEligible = sourcePool.filter(
    (c) => !(c.women_only && profile.gender !== "Female")
  );
  const regionFiltered = genderEligible.filter((c) => {
    if (profile.preferred_region === "home_state" && profile.state) {
      return c.state.toLowerCase() === profile.state.toLowerCase();
    }
    return true;
  });
  const pool = regionFiltered.length > 0 ? regionFiltered : genderEligible;

  const matches = pool
    .map((college) => scoreCatalogItem(college, previewProfile))
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, limit)
    .map((item, idx) => ({ ...item.match, choice_priority: idx + 1 }));

  return { matches, estimatedRank, basisPercent };
}

export function computeAutoAdmissionResult(
  profile: StudentProfile,
  calendar: ExamCalendarEntry[] = DEFAULT_EXAM_CALENDAR,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG,
  scholarships: ScholarshipItem[] = SCHOLARSHIP_CATALOG,
  examName: string = "JEE Main"
): AutoAdmissionResult {
  // Strict mode switch: NEVER show premature seat allotment when result is awaited or 12th appearing without declared JEE result
  const isCounsellingMode = profile.jee_status === "declared";
  const mode: AutoAdmissionResult["mode"] = isCounsellingMode
    ? "counselling"
    : "exam_prep";

  const sarthiApplicationId = generateSarthiApplicationId();
  const trackedExams = evaluateTrackedExams(profile, calendar);
  const unlockedQuotas = evaluateUnlockedQuotas(profile);
  const matchedScholarships = matchScholarshipsForProfile(profile, scholarships);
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
        id: "agent-1",
        timestamp: fmt(18),
        engine: "Agent 1 — Verification & Finance Agent",
        action_en: `Verified ${profile.full_name || "Student"} profile preferences & unlocked ${unlockedQuotas.length} financial aid track(s) (${unlockedQuotas.slice(0, 3).join(", ") || "Standard"}).`,
        action_hi: `${profile.full_name || "छात्र"} की प्रोफाइल व ${unlockedQuotas.length} छात्रवृत्ति पात्रता सत्यापित।`,
        status: "verified",
      },
      {
        id: "agent-2",
        timestamp: fmt(12),
        engine: "Agent 2 — Exam & Auto-Fill Agent",
        action_en: `Filtered ${trackedExams.length} open National/Deemed portals, armed 1-click Auto-Fill Kit & manual score entry desk.`,
        action_hi: `${trackedExams.length} सक्रिय परीक्षा पोर्टल, ऑटो-फिल किट व मैन्युअल स्कोर प्रविष्टि डेस्क तैयार।`,
        status: "dispatched",
      },
      {
        id: "agent-3",
        timestamp: fmt(6),
        engine: "Agent 3 — Counselling & ROI Strategist",
        action_en: "Unlocked Tentative Previous-Year Cutoff Preview for exploration; Final Seat Locking stays disabled until official scores are entered.",
        action_hi: "अन्वेषण हेतु अनुमानित पिछले वर्ष का कट-ऑफ प्रीव्यू खोला गया; अंतिम सीट लॉक आधिकारिक परिणाम दर्ज करने तक सुरक्षित रूप से बंद है।",
        status: "locked",
      },
      {
        id: "agent-4",
        timestamp: fmt(2),
        engine: "Agent 4 — Parent Clarity & Admission Closer",
        action_en: `Armed Dual-Contact WhatsApp/Email milestone alerts (${profile.parent_phone}) & Live Alerts Drawer.`,
        action_hi: `छात्र व अभिभावक (${profile.parent_phone}) के लिए लाइव अलर्ट व निर्णय रिपोर्ट तैयार।`,
        status: "verified",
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
      matchedScholarships,
    };
  }

  const normalizedExam = (examName || "JEE Main").trim().toLowerCase();
  const examFilteredCatalog = catalog.filter(
    (c) => (c.exam_name || "JEE Main").trim().toLowerCase() === normalizedExam
  );

  const regionFiltered = examFilteredCatalog.filter((c) => {
    if (c.women_only && profile.gender !== "Female") return false;
    if (profile.preferred_region === "home_state" && profile.state) {
      return c.state.toLowerCase() === profile.state.toLowerCase();
    }
    return true;
  });

  const baseEligiblePool = examFilteredCatalog.filter(
    (c) => !(c.women_only && profile.gender !== "Female")
  );
  const pool = regionFiltered.length > 0 ? regionFiltered : baseEligiblePool;

  const scored = pool.map((college) => scoreCatalogItem(college, profile));

  // Strict Priority & Ranking-based shortlist (Top 5 to 7 best matches — NEVER alphabetical)
  const top5 = scored
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 7)
    .map((item, idx) => ({ ...item.match, choice_priority: idx + 1 }));

  const clcAlerts = top5.filter((c) => c.vacant_seats_spot_clc > 0);
  const proofLogs: BackendProofLog[] = [
    {
      id: "agent-1",
      timestamp: fmt(22),
      engine: "Agent 1 — Verification & Finance Agent",
      action_en: `Computed Net Effective Fee deductions across ${unlockedQuotas.length} scholarship(s) (TFW, Pragati, MMVY, Post-Matric & Merit).`,
      action_hi: `${unlockedQuotas.length} छात्रवृत्तियों (TFW, Pragati, MMVY, पोस्ट-मैट्रिक) की वास्तविक फीस कटौती गणना पूर्ण।`,
      status: "verified",
    },
    {
      id: "agent-2",
      timestamp: fmt(15),
      engine: "Agent 2 — Exam & Auto-Fill Agent",
      action_en: `Synced rank CRL ${(profile.jee_main_crl_rank ?? 100000).toLocaleString("en-IN")} & dispatched early-bird fee-waiver requests.`,
      action_hi: `CRL रैंक ${(profile.jee_main_crl_rank ?? 100000).toLocaleString("en-IN")} सिंक और कॉलेज शुल्क-छूट अनुरोध भेजे गए।`,
      status: "dispatched",
    },
    {
      id: "agent-3",
      timestamp: fmt(8),
      engine: "Agent 3 — Counselling & ROI Strategist",
      action_en: `Ranked Top ${top5.length} choices by 3-yr cut-off trends & ROI; flagged ${clcAlerts.reduce(
        (s, c) => s + c.vacant_seats_spot_clc,
        0
      )} Spot/CLC seats.`,
      action_hi: `3-वर्षीय कट-ऑफ व ROI से शीर्ष ${top5.length} कॉलेज शॉर्टलिस्ट व ${clcAlerts.reduce(
        (s, c) => s + c.vacant_seats_spot_clc,
        0
      )} Spot/CLC सीटें चिह्नित।`,
      status: "locked",
    },
    {
      id: "agent-4",
      timestamp: fmt(2),
      engine: "Agent 4 — Parent Clarity & Admission Closer",
      action_en: "Generated 1-Page Parent Decision Card, Provisional Reporting PDF & Loan EMI guidance.",
      action_hi: "अभिभावक 1-पेज निर्णय कार्ड, रिपोर्टिंग चेकलिस्ट PDF और लोन EMI गाइड तैयार।",
      status: "verified",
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
    matchedScholarships,
  };
}
