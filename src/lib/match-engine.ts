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

function getQuotaLabel(
  college: CollegeCatalogItem,
  profile: StudentProfile
): { quota: string; effectiveFee: number } {
  const isTfw = profile.annual_family_income_inr <= 800000;
  const isMmvy =
    profile.state === "Madhya Pradesh" &&
    profile.annual_family_income_inr <= 600000 &&
    ((profile.board === "MPBSE" && profile.class_12_expected_percent >= 70) ||
      profile.class_12_expected_percent >= 85) &&
    profile.jee_main_crl_rank <= 150000 &&
    college.mmvy_eligible;

  if (isMmvy) {
    return {
      quota: `${profile.state} Home State + MMVY Waiver`,
      effectiveFee: Math.round(college.annual_tuition_fee_inr * 0.12),
    };
  }
  if (isTfw && college.tfw_seats_available) {
    return {
      quota: "TFW Quota (Tuition Fee Waiver)",
      effectiveFee: Math.round(college.annual_tuition_fee_inr * 0.18),
    };
  }
  return {
    quota: `${profile.category} (${profile.state} Quota)`,
    effectiveFee: college.annual_tuition_fee_inr,
  };
}

export function computeTop5Matches(
  profile: StudentProfile,
  catalog: CollegeCatalogItem[] = COLLEGE_CATALOG
): CollegeMatch[] {
  const scored = catalog.map((college) => {
    const closingRank = getApplicableClosingRank(college, profile);
    const { quota, effectiveFee } = getQuotaLabel(college, profile);
    const total4YrFee = Math.max(effectiveFee * 4, 20000);

    const roiScore = Number(
      (((college.nirf_median_package_lpa * 100000) / total4YrFee) * 100).toFixed(1)
    );

    const ratio = closingRank / Math.max(profile.jee_main_crl_rank, 1);
    let probability = 24;
    if (ratio >= 1.45) probability = 93;
    else if (ratio >= 1.15) probability = 81;
    else if (ratio >= 0.95) probability = 66;
    else if (ratio >= 0.72) probability = 44;
    else if (ratio >= 0.5) probability = 29;

    const tier_bucket: CollegeMatch["tier_bucket"] =
      probability >= 75 ? "backup" : probability >= 45 ? "target" : "dream";

    const branchMatchBonus = profile.preferred_branches.includes(college.branch_code)
      ? 24
      : 0;
    const budgetOkBonus = effectiveFee <= profile.max_annual_budget_inr ? 18 : -15;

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
        effective_annual_fee_inr: effectiveFee,
        total_4yr_net_fee_inr: total4YrFee,
        closing_rank_applicable: closingRank,
        roi_score: roiScore,
        tier_bucket,
        match_probability_pct: probability,
        quota_applied: quota,
        outreach_status: "provisional_offer" as const,
        provisional_offer_code: `AS-${college.branch_code}-2027`,
      },
    };
  });

  return scored
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 5)
    .map((item) => item.match);
}
