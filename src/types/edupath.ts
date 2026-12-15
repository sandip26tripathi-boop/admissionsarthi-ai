export type Language = "en" | "hi";

export type Category = "GEN" | "OBC" | "SC" | "ST" | "EWS";

export interface StudentProfile {
  full_name: string;
  dob: string;
  phone: string;
  email: string;
  state: string;
  district: string;
  category: Category;
  annual_family_income_inr: number;
  board: "MPBSE" | "CBSE" | "ICSE" | "Other";
  class_10_percent: number;
  class_12_expected_percent: number;
  pcm_percent: number;
  jee_main_percentile: number;
  jee_main_crl_rank: number;
  mock_test_score_300: number;
  preferred_branches: string[];
  max_annual_budget_inr: number;
  preferred_states: string[];
}

export interface DocumentItem {
  id: string;
  doc_type:
    | "marksheet_10"
    | "marksheet_12"
    | "jee_scorecard"
    | "income_cert"
    | "caste_cert"
    | "domicile_cert";
  source: "digilocker_pdf" | "manual_upload";
  file_name: string;
  extracted_name: string;
  name_matched: boolean;
  expiry_date: string | null;
  is_expired: boolean;
  verification_status: "verified" | "pending" | "mismatch" | "expired";
  extracted_pcm_percent?: number;
  extracted_income_inr?: number;
  extracted_summary_en: string;
  extracted_summary_hi: string;
}

export interface CollegeCatalogItem {
  id: string;
  name_en: string;
  name_hi: string;
  short_name: string;
  city: string;
  state: string;
  college_type: string;
  nirf_rank: number | null;
  aicte_approved: boolean;
  counselling_authority: string;
  counselling_fee_inr: number;
  branch_code: string;
  branch_name: string;
  annual_tuition_fee_inr: number;
  hostel_fee_annual_inr: number;
  tfw_seats_available: boolean;
  mmvy_eligible: boolean;
  closing_rank_gen: number;
  closing_rank_obc: number;
  closing_rank_sc: number;
  closing_rank_st: number;
  closing_rank_ews: number;
  closing_rank_tfw: number;
  nirf_median_package_lpa: number;
  highest_package_lpa: number;
  three_year_placement_pct: number;
  vacant_seats_spot_clc: number;
  admission_email: string;
  campus_image_url: string;
}

export interface CollegeMatch extends CollegeCatalogItem {
  effective_annual_fee_inr: number;
  total_4yr_net_fee_inr: number;
  closing_rank_applicable: number;
  roi_score: number;
  tier_bucket: "dream" | "target" | "backup";
  match_probability_pct: number;
  quota_applied: string;
  outreach_status: "sent" | "provisional_offer" | "confirmed";
  provisional_offer_code: string;
}
