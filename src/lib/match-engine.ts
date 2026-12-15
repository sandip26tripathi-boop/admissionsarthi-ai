import {
  CollegeCatalogItem,
  CollegeMatch,
  StudentProfile,
} from "@/types/edupath";
import { COLLEGE_CATALOG } from "@/lib/mock-data";

function getApplicableClosingRank(
  college: CollegeCatalogItem,
  profile: StudentProfile
): number {
  const isTfw = profile.annual_family_income_inr <= 800000;
  if (isTfw && college.tfw_seats_available) {
    return college.closing_rank_tfw;
  }
  switch (profile.category) {
    case "OBC":
      return college.closing_rank_obc;
    case "SC":
      return college.closing_rank_sc;
    case "ST":
      return college.closing_rank_st;
    case "EWS":
      return college.closing_rank_ews;
    default:
      return college.closing_rank_gen;
  }
}

function computeEffectiveAnnualFee(
  college: CollegeCatalogItem,
  profile: StudentProfile
): number {
  const isTfw = profile.annual_family_income_inr <= 800000;
  const isMmvy =
    profile.state === "Madhya Pradesh" &&
    profile.annual_family_income_inr <= 600000 &&
    ((profile.board === "MPBSE" && profile.class_12_expected_percent >= 70) ||
      profile.class_12_expected_percent >= 85) &&
    profile.jee_main_crl_rank <= 150000 &&
    college.mmvy_eligible;

  if (isMmvy) {
    // MMVY covers up to full tuition (student pays minimal exam/caution fees)
    return Math.round(college.annual_tuition_fee_inr * 0.12);
  }
  if (isTfw && college.tfw_seats_available) {
    return Math.round(college.annual_tuition_fee_inr * 0.18);
  }
  return college.annual_tuition_fee_inr;
}

/**
 * Automated Match & Lock Engine:
 * Scores verified NIRF/AICTE colleges strictly by Fee-to-Package ROI,
 * NIRF Median Salary, 3-Year Placement %, and rank probability,
 * then locks ONLY the Top 5 matches (no endless directory).
 */
export function computeTop5Matches(
  profile: StudentProfile,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG
): CollegeMatch[] {
  const scored = catalog.map((college) => {
    const closingRank = getApplicableClosingRank(college, profile);
    const effectiveFee = computeEffectiveAnnualFee(college, profile);
    const total4YrFee = Math.max(effectiveFee * 4, 20000);

    // Verified ROI Score = (4-yr median earnings proxy / 4-yr net fee) * 100
    const roiScore = Number(
      (((college.nirf_median_package_lpa * 100000) / total4YrFee) * 100).toFixed(1)
    );

    // Probability based on student CRL rank vs closing rank
    const ratio = closingRank / Math.max(profile.jee_main_crl_rank, 1);
    let probability = 18;
    if (ratio >= 1.45) probability = 92;
    else if (ratio >= 1.15) probability = 78;
    else if (ratio >= 0.95) probability = 62;
    else if (ratio >= 0.72) probability = 41;
    else if (ratio >= 0.5) probability = 26;

    const tier_bucket: CollegeMatch["tier_bucket"] =
      probability >= 75 ? "backup" : probability >= 40 ? "target" : "dream";

    const branchMatchBonus = profile.preferred_branches.includes(college.branch_code)
      ? 22
      : 0;
    const budgetOkBonus = effectiveFee <= profile.max_annual_budget_inr ? 18 : -15;
    const stateBonus = profile.preferred_states.includes(college.state) ? 10 : 0;

    const compositeScore =
      probability * 0.4 +
      college.three_year_placement_pct * 0.35 +
      college.nirf_median_package_lpa * 2.5 +
      Math.min(roiScore / 15, 25) +
      branchMatchBonus +
      budgetOkBonus +
      stateBonus;

    return {
      compositeScore,
      match: {
        ...college,
        effective_annual_fee_inr: effectiveFee,
        total_4yr_net_fee_inr: total4YrFee,
        closing_rank_applicable: closingRank,
        roi_score: roiScore,
        tier_bucket,
        match_probability_pct: probability,
        outreach_status: "not_sent" as const,
      },
    };
  });

  return scored
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 5)
    .map((item) => item.match);
}
