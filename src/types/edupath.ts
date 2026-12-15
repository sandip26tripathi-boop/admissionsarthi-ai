export type Language = "en" | "hi" | "bho";

export type Category = "GEN" | "OBC" | "SC" | "ST" | "EWS";

export type AgentName =
  | "agent_1_eligibility"
  | "agent_2_exam_radar"
  | "agent_3_college_roi"
  | "agent_4_outreach"
  | "agent_5_advisor";

export type AgentStatus = "idle" | "running" | "completed" | "failed";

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
  extracted_summary_bho: string;
}

export interface ExamItem {
  id: string;
  code: string;
  name_en: string;
  name_hi: string;
  name_bho: string;
  conducting_body: string;
  exam_level: "national" | "state" | "private" | "counselling";
  registration_deadline: string;
  exam_date: string;
  application_fee_gen: number;
  application_fee_reserved: number;
  required_docs: string[];
  eligible: boolean;
  eligibility_reason_en: string;
  eligibility_reason_hi: string;
  eligibility_reason_bho: string;
  status: "open" | "closing_soon" | "upcoming" | "closed";
  official_url: string;
}

export interface NodalOfficer {
  name: string;
  designation: string;
  phone: string;
  email: string;
  clc_desk_hours: string;
}

export interface CollegeCatalogItem {
  id: string;
  name_en: string;
  name_hi: string;
  name_bho: string;
  short_name: string;
  city: string;
  state: string;
  college_type: string;
  nirf_rank: number | null;
  aicte_approved: boolean;
  counselling_authority: string;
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
  nodal_officer: NodalOfficer;
}

export interface CollegeMatch extends CollegeCatalogItem {
  effective_annual_fee_inr: number;
  total_4yr_net_fee_inr: number;
  closing_rank_applicable: number;
  roi_score: number;
  tier_bucket: "dream" | "target" | "backup";
  match_probability_pct: number;
  outreach_status: "not_sent" | "drafted" | "sent" | "replied" | "provisional_offer" | "confirmed";
  outreach_subject?: string;
  outreach_body?: string;
  reply_summary_en?: string;
  reply_summary_hi?: string;
  reply_summary_bho?: string;
  provisional_offer_code?: string;
}

export interface AgentPipelineState {
  id: AgentName;
  step: number;
  title_en: string;
  title_hi: string;
  title_bho: string;
  status: AgentStatus;
  summary_en: string;
  summary_hi: string;
  summary_bho: string;
}

export interface SemesterRoadmapItem {
  semester: number;
  title_en: string;
  title_hi: string;
  title_bho: string;
  skills: string[];
  target_milestone: string;
}
