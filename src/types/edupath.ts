export type Language = "en" | "hi";

export type Category = "GEN" | "OBC-NCL" | "SC" | "ST" | "EWS";
export type Gender = "Female" | "Male" | "Other";
export type Class12Status = "10th_passed" | "appearing" | "passed";
export type JeeStatus = "declared" | "awaited";
export type AdmissionRegion = "home_state" | "all_india";
export type BudgetCap = "up_to_1_5L" | "1_5L_2_5L" | "above_2_5L" | "";
export type IncomeSlab =
  | "0_1L"
  | "1L_2_5L"
  | "2_5L_5L"
  | "5L_8L"
  | "ABOVE_8L"
  | "";

export type DocumentSlotType =
  | "photo"
  | "signature"
  | "marksheet_10"
  | "marksheet_12"
  | "category_cert"
  | "domicile_cert"
  | "income_cert"
  | "tc_migration_cert"
  | "intro_video";

export interface StudentProfile {
  full_name: string;
  dob: string;
  gender: Gender | "";
  phone: string;
  email: string;
  parent_phone: string;
  parent_email: string;
  state: string;
  district: string;
  category: Category | "";
  income_slab: IncomeSlab;
  annual_family_income_inr: number | null;
  board: "MPBSE" | "CBSE" | "ICSE" | "Other";
  class_12_status: Class12Status;
  class_12_passing_year?: string;
  class_10_percent: number | null;
  class_12_expected_percent: number | null;
  pcm_percent: number | null;
  jee_status: JeeStatus;
  jee_main_percentile: number | null;
  jee_main_crl_rank: number | null;
  targeting_jee_advanced: boolean;
  preferred_branches: string[];
  preferred_region: AdmissionRegion;
  budget_cap?: BudgetCap;
  max_annual_budget_inr: number | null;
  partner_referral_code?: string;
  telegram_chat_id?: string;
  digilocker_fetched: boolean;
  dpdp_consent: boolean;
}

export interface DocumentItem {
  id: string;
  doc_type: DocumentSlotType;
  source: "digilocker_pdf" | "digilocker_oauth" | "manual_upload";
  file_name: string;
  file_size_bytes?: number;
  preview_url?: string;
  extracted_name: string;
  name_matched: boolean;
  expiry_date: string | null;
  is_expired: boolean;
  verification_status: "verified" | "pending" | "mismatch" | "expired" | "invalid_doc";
  alert_message_en?: string;
  alert_message_hi?: string;
  renewal_advisory?: boolean;
  advisory_message_en?: string;
  advisory_message_hi?: string;
  optimized_preview_url?: string;
  optimized_file_name?: string;
  optimized_size_bytes?: number;
  optimized_spec_label?: string;
  extracted_pcm_percent?: number;
  extracted_income_inr?: number;
  extracted_summary_en: string;
  extracted_summary_hi: string;
}

export interface ExamCalendarEntry {
  id: string;
  code: string;
  name_en: string;
  name_hi: string;
  conducting_body: string;
  registration_start: string;
  registration_deadline: string;
  exam_date: string;
  exam_fee_gen: number;
  exam_fee_reserved: number;
  admit_card_status_en: string;
  admit_card_status_hi: string;
  exam_city_hint: string;
  cutoff_window_note: string;
  official_url: string;
  priority_rank?: number;
}

export interface CollegeCatalogItem {
  id: string;
  name_en: string;
  name_hi: string;
  short_name: string;
  city: string;
  state: string;
  address: string;
  reporting_date: string;
  college_type: string;
  nirf_rank: number | null;
  aicte_approved: boolean;
  counselling_authority: string;
  counselling_fee_inr: number;
  exam_name?: string;
  branch_code: string;
  branch_name: string;
  annual_tuition_fee_inr: number;
  hostel_fee_annual_inr: number;
  tfw_seats_available: boolean;
  mmvy_eligible: boolean;
  opening_rank_3yr: number;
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
  nodal_officer_name: string;
  nodal_officer_phone: string;
  campus_image_url: string;
  official_url?: string;
  official_website?: string;
  anti_ragging_url?: string;
  safety_score?: number;
  girls_hostel_available?: boolean;
  girls_special_features?: string[];
  nba_naac_accreditation?: string;
  installment_support?: boolean;
  low_upfront_scholarship_support?: boolean;
  pm_vidyalaxmi_eligible?: boolean;
  first_day_reporting_deposit_inr?: number;
  women_only?: boolean;
  campus_safety_index?: string;
}

export interface CollegeMatch extends CollegeCatalogItem {
  choice_priority: number;
  gross_annual_tuition_fee_inr: number;
  scholarship_deduction_annual_inr: number;
  scholarship_scheme_names: string[];
  effective_annual_fee_inr: number;
  total_4yr_net_fee_inr: number;
  first_day_deposit_inr: number;
  post_scholarship_refund_inr: number;
  closing_rank_applicable: number;
  roi_score: number;
  roi_ratio: number;
  fit_category: "Safe" | "Moderate" | "Dream";
  tier_bucket: "dream" | "target" | "backup";
  admission_probability_band: "High" | "Moderate" | "Competitive";
  safety_score: number;
  girls_hostel_available: boolean;
  girls_special_features: string[];
  official_website: string;
  anti_ragging_url: string;
  fits_budget_cap: boolean;
  girl_specific_scholarships: string[];
  sakhi_supernumerary_applied: boolean;
  match_probability_pct: number;
  quota_applied: string;
  outreach_status: "sent" | "provisional_offer" | "confirmed";
  provisional_offer_code: string;
}

export interface ScholarshipItem {
  id: string;
  name_en: string;
  name_hi: string;
  provider: string;
  benefit_amount_en: string;
  benefit_amount_hi: string;
  annual_benefit_inr: number;
  deadline_date: string;
  eligible_gender: "All" | "Female";
  eligible_categories: string[];
  eligible_states: string[];
  max_family_income_inr: number;
  official_url: string;
  notes_en?: string;
  notes_hi?: string;
}

export interface BackendProofLog {
  id: string;
  timestamp: string;
  engine: string;
  action_en: string;
  action_hi: string;
  status: "verified" | "dispatched" | "locked";
}

export interface PlanBPathway {
  pathway_en: string;
  pathway_hi: string;
  backup_college: string;
  estimated_fee_inr: number;
  guarantee_note_en: string;
  guarantee_note_hi: string;
}

export interface AutoAdmissionResult {
  sarthiApplicationId: string;
  mode: "exam_prep" | "counselling";
  unlockedQuotas: string[];
  trackedExams: ExamCalendarEntry[];
  top5: CollegeMatch[];
  clcAlerts: CollegeMatch[];
  planB: PlanBPathway;
  proofLogs: BackendProofLog[];
  matchedScholarships?: ScholarshipItem[];
  aiCounselingSummary?: string;
}

export interface AdminLeadRecord {
  id: string;
  sarthi_application_id: string;
  full_name: string;
  email: string;
  phone: string;
  parent_phone: string;
  parent_email: string;
  dob: string;
  gender: string;
  state: string;
  category: string;
  annual_family_income_inr: number;
  class_12_status: string;
  pcm_or_expected_percent: number;
  jee_status: string;
  jee_crl_rank: number | null;
  preferred_branches: string;
  preferred_region: string;
  top_matched_college: string;
  docs_count: number;
  dpdp_consent: boolean;
  created_at: string;
}

export interface AdminAgentLogRecord {
  id: string;
  sarthi_application_id: string;
  student_name: string;
  agent_name: string;
  status: string;
  summary: string;
  created_at: string;
}

export interface PersonalizedAlertItem {
  id: string;
  category: "action_required" | "admit_radar" | "outreach_seat";
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
  action_type: "open_form" | "upload_roll" | "review_offer";
  action_label_en: string;
  action_label_hi: string;
  target_code?: string;
  timestamp: string;
}

export type OutreachCommunicationStage =
  | "inquiry_sent"
  | "college_replied"
  | "offer_ready";

export interface CollegeCommunicationRecord {
  id: string;
  sarthi_application_id: string;
  student_email?: string;
  college_id: string;
  college_name: string;
  recipient_email: string;
  direction: "outbound" | "inbound" | "auto_reply";
  stage: OutreachCommunicationStage;
  subject: string;
  message_body: string;
  offer_summary?: string;
  net_payable_fee_inr?: number | null;
  requires_parent_approval: boolean;
  created_at: string;
}

export type ResultStatus = "Awaiting Result" | "Qualified" | "Passed" | "Not Qualified";

export interface SubmittedApplicationRecord {
  sarthi_application_id: string;
  exam_code: string;
  exam_name: string;
  application_number: string;
  result_status: ResultStatus;
  percentile: number | null;
  rank: number | null;
  next_step_alert_en?: string;
  next_step_alert_hi?: string;
  updated_at: string;
}
