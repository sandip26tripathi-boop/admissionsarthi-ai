import { getServerEnv } from "@/lib/env";
import { cacheGetOrSet } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { COLLEGE_CATALOG, SCHOLARSHIP_CATALOG } from "@/lib/mock-data";
import { CollegeCatalogItem, ScholarshipItem } from "@/types/edupath";

export interface LiveCatalogBundle {
  colleges: CollegeCatalogItem[];
  scholarships: ScholarshipItem[];
  cutoffsCount: number;
  source: "supabase_live" | "catalog_fallback";
  syncedAt: string;
}

interface RawCollegeRow {
  id: string;
  name?: string;
  name_en?: string;
  name_hi?: string;
  short_name?: string;
  city?: string;
  state?: string;
  address?: string;
  reporting_date?: string;
  college_type?: string;
  nirf_rank?: number | null;
  aicte_approved?: boolean;
  counselling_authority?: string;
  counselling_fee_inr?: number;
  annual_tuition_fee?: number;
  annual_tuition_fee_inr?: number;
  annual_hostel_fee?: number;
  hostel_fee_annual_inr?: number;
  tfw_seats_available?: boolean;
  mmvy_eligible?: boolean;
  nirf_median_package_lpa?: number;
  highest_package_lpa?: number;
  placement_percent?: number;
  three_year_placement_pct?: number;
  vacant_seats_spot_clc?: number;
  admission_email?: string;
  nodal_officer_name?: string;
  nodal_officer_phone?: string;
  campus_image_url?: string;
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

interface RawCutoffRow {
  college_id: string;
  exam_name?: string;
  branch_code?: string;
  branch_name?: string;
  quota?: string;
  opening_rank_3yr?: number;
  closing_rank_gen?: number;
  closing_rank_obc?: number;
  closing_rank_sc?: number;
  closing_rank_st?: number;
  closing_rank_ews?: number;
  closing_rank_tfw?: number;
}

interface RawScholarshipRow {
  id: string;
  name?: string;
  name_en?: string;
  name_hi?: string;
  provider?: string;
  benefit_amount_en?: string;
  benefit_amount_hi?: string;
  annual_benefit_inr?: number;
  deadline_date?: string;
  eligible_gender?: "All" | "Female";
  eligible_categories?: string[];
  eligible_states?: string[];
  max_family_income_inr?: number;
  official_url?: string;
  notes_en?: string;
  notes_hi?: string;
}

function getSafeSupabaseDebugMeta() {
  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
  const cleanUrl = supabaseUrl.trim().replace(/^['"]+|['"]+$/g, "").trim();
  let urlHost = "none";
  if (cleanUrl) {
    try {
      urlHost = new URL(cleanUrl).host;
    } catch {
      urlHost = "invalid";
    }
  }
  return {
    hasUrl: Boolean(cleanUrl),
    urlHost,
    hasKey: Boolean(supabaseServiceRoleKey.trim()),
  };
}

async function querySupabaseCatalog(): Promise<LiveCatalogBundle> {
  const admin = createSupabaseAdminClient();
  const syncedAt = new Date().toISOString();

  if (!admin) {
    return {
      colleges: COLLEGE_CATALOG,
      scholarships: SCHOLARSHIP_CATALOG,
      cutoffsCount: COLLEGE_CATALOG.length,
      source: "catalog_fallback",
      syncedAt,
    };
  }

  try {
    const [collegesRes, cutoffsRes, scholarshipsRes] = await Promise.all([
      admin.from("colleges").select("*").limit(200),
      admin.from("college_cutoffs").select("*").limit(1500),
      admin.from("scholarships").select("*").limit(100),
    ]);

    const rawColleges = (collegesRes.data ?? []) as RawCollegeRow[];
    const rawCutoffs = (cutoffsRes.data ?? []) as RawCutoffRow[];
    const rawScholarships = (scholarshipsRes.data ?? []) as RawScholarshipRow[];

    const debugMeta =
      collegesRes.error || cutoffsRes.error || scholarshipsRes.error
        ? getSafeSupabaseDebugMeta()
        : null;

    if (collegesRes.error) {
      console.warn("[catalog-service] Supabase colleges query error:", {
        ...debugMeta,
        code: collegesRes.error.code,
        message: collegesRes.error.message,
        errorDetails: collegesRes.error.details,
        errorHint: collegesRes.error.hint,
      });
    }
    if (cutoffsRes.error) {
      console.warn("[catalog-service] Supabase college_cutoffs query error:", {
        ...debugMeta,
        code: cutoffsRes.error.code,
        message: cutoffsRes.error.message,
        errorDetails: cutoffsRes.error.details,
        errorHint: cutoffsRes.error.hint,
      });
    }
    if (scholarshipsRes.error) {
      console.warn("[catalog-service] Supabase scholarships query error:", {
        ...debugMeta,
        code: scholarshipsRes.error.code,
        message: scholarshipsRes.error.message,
        errorDetails: scholarshipsRes.error.details,
        errorHint: scholarshipsRes.error.hint,
      });
    }

    if (collegesRes.error || rawColleges.length === 0) {
      return {
        colleges: COLLEGE_CATALOG,
        scholarships:
          !scholarshipsRes.error && rawScholarships.length > 0
            ? rawScholarships.map(mapScholarshipRow)
            : SCHOLARSHIP_CATALOG,
        cutoffsCount: rawCutoffs.length || COLLEGE_CATALOG.length,
        source: "catalog_fallback",
        syncedAt,
      };
    }

    const cutoffsByCollege = new Map<string, RawCutoffRow[]>();
    for (const c of rawCutoffs) {
      const list = cutoffsByCollege.get(c.college_id) ?? [];
      list.push(c);
      cutoffsByCollege.set(c.college_id, list);
    }

    const mergedColleges: CollegeCatalogItem[] = [];
    for (const row of rawColleges) {
      const matchingCutoffs = cutoffsByCollege.get(row.id) ?? [undefined];
      const baseFallback =
        COLLEGE_CATALOG.find((item) => item.id === row.id) ?? COLLEGE_CATALOG[0];

      for (const cutoff of matchingCutoffs) {
        const branchCode = cutoff?.branch_code ?? baseFallback.branch_code ?? "CSE";
        mergedColleges.push({
          ...baseFallback,
          id:
            matchingCutoffs.length > 1 && cutoff
              ? `${row.id}-${branchCode.toLowerCase()}`
              : row.id,
          name_en: row.name_en ?? row.name ?? baseFallback.name_en,
          name_hi: row.name_hi ?? row.name_en ?? row.name ?? baseFallback.name_hi,
          short_name: row.short_name ?? row.name_en ?? row.name ?? baseFallback.short_name,
          city: row.city ?? baseFallback.city,
          state: row.state ?? baseFallback.state,
          address: row.address ?? baseFallback.address,
          reporting_date: row.reporting_date ?? baseFallback.reporting_date,
          college_type: row.college_type ?? baseFallback.college_type,
          nirf_rank: row.nirf_rank !== undefined ? row.nirf_rank : baseFallback.nirf_rank,
          aicte_approved: row.aicte_approved ?? true,
          counselling_authority:
            row.counselling_authority ?? baseFallback.counselling_authority,
          counselling_fee_inr:
            row.counselling_fee_inr ?? baseFallback.counselling_fee_inr,
          exam_name: cutoff?.exam_name ?? "JEE Main",
          branch_code: branchCode,
          branch_name:
            cutoff?.branch_name ?? baseFallback.branch_name,
          annual_tuition_fee_inr: Number(
            row.annual_tuition_fee_inr ??
              row.annual_tuition_fee ??
              baseFallback.annual_tuition_fee_inr
          ),
          hostel_fee_annual_inr: Number(
            row.hostel_fee_annual_inr ??
              row.annual_hostel_fee ??
              baseFallback.hostel_fee_annual_inr
          ),
          tfw_seats_available:
            row.tfw_seats_available ?? baseFallback.tfw_seats_available,
          mmvy_eligible: row.mmvy_eligible ?? baseFallback.mmvy_eligible,
          opening_rank_3yr:
            Number(cutoff?.opening_rank_3yr ?? baseFallback.opening_rank_3yr),
          closing_rank_gen:
            Number(cutoff?.closing_rank_gen ?? baseFallback.closing_rank_gen),
          closing_rank_obc:
            Number(cutoff?.closing_rank_obc ?? baseFallback.closing_rank_obc),
          closing_rank_sc:
            Number(cutoff?.closing_rank_sc ?? baseFallback.closing_rank_sc),
          closing_rank_st:
            Number(cutoff?.closing_rank_st ?? baseFallback.closing_rank_st),
          closing_rank_ews:
            Number(cutoff?.closing_rank_ews ?? baseFallback.closing_rank_ews),
          closing_rank_tfw:
            Number(cutoff?.closing_rank_tfw ?? baseFallback.closing_rank_tfw),
          nirf_median_package_lpa: Number(
            row.nirf_median_package_lpa ?? baseFallback.nirf_median_package_lpa
          ),
          highest_package_lpa: Number(
            row.highest_package_lpa ?? baseFallback.highest_package_lpa
          ),
          three_year_placement_pct: Number(
            row.three_year_placement_pct ??
              row.placement_percent ??
              baseFallback.three_year_placement_pct
          ),
          vacant_seats_spot_clc: Number(
            row.vacant_seats_spot_clc ?? baseFallback.vacant_seats_spot_clc
          ),
          admission_email: row.admission_email ?? baseFallback.admission_email,
          nodal_officer_name:
            row.nodal_officer_name ?? baseFallback.nodal_officer_name,
          nodal_officer_phone:
            row.nodal_officer_phone ?? baseFallback.nodal_officer_phone,
          campus_image_url: row.campus_image_url ?? baseFallback.campus_image_url,
          official_url: row.official_url ?? baseFallback.official_url,
          official_website:
            row.official_website ??
            row.official_url ??
            baseFallback.official_website ??
            "https://www.aicte-india.org/",
          anti_ragging_url:
            row.anti_ragging_url ??
            baseFallback.anti_ragging_url ??
            "https://www.antiragging.in/",
          safety_score: Number(
            row.safety_score ?? baseFallback.safety_score ?? 4.6
          ),
          girls_hostel_available:
            row.girls_hostel_available ?? baseFallback.girls_hostel_available ?? true,
          girls_special_features:
            Array.isArray(row.girls_special_features) &&
            row.girls_special_features.length > 0
              ? row.girls_special_features
              : baseFallback.girls_special_features ?? [],
          nba_naac_accreditation:
            row.nba_naac_accreditation ?? baseFallback.nba_naac_accreditation,
          installment_support:
            row.installment_support ?? baseFallback.installment_support,
          low_upfront_scholarship_support:
            row.low_upfront_scholarship_support ??
            baseFallback.low_upfront_scholarship_support,
          pm_vidyalaxmi_eligible:
            row.pm_vidyalaxmi_eligible ?? baseFallback.pm_vidyalaxmi_eligible,
          first_day_reporting_deposit_inr:
            row.first_day_reporting_deposit_inr ??
            baseFallback.first_day_reporting_deposit_inr,
          women_only: row.women_only ?? baseFallback.women_only,
          campus_safety_index:
            row.campus_safety_index ?? baseFallback.campus_safety_index,
        });
      }
    }

    const scholarships =
      !scholarshipsRes.error && rawScholarships.length > 0
        ? rawScholarships.map(mapScholarshipRow)
        : SCHOLARSHIP_CATALOG;

    return {
      colleges: mergedColleges,
      scholarships,
      cutoffsCount: rawCutoffs.length || mergedColleges.length,
      source: "supabase_live",
      syncedAt,
    };
  } catch (err) {
    console.warn("[catalog-service] querySupabaseCatalog exception:", {
      error: err instanceof Error ? err.message : String(err),
    });
    return {
      colleges: COLLEGE_CATALOG,
      scholarships: SCHOLARSHIP_CATALOG,
      cutoffsCount: COLLEGE_CATALOG.length,
      source: "catalog_fallback",
      syncedAt,
    };
  }
}

function mapScholarshipRow(row: RawScholarshipRow): ScholarshipItem {
  return {
    id: row.id,
    name_en: row.name_en ?? "Scholarship Scheme",
    name_hi: row.name_hi ?? row.name_en ?? "छात्रवृत्ति योजना",
    provider: row.provider ?? "Government / Institutional",
    benefit_amount_en: row.benefit_amount_en ?? "Fee Support",
    benefit_amount_hi:
      row.benefit_amount_hi ?? row.benefit_amount_en ?? "फीस सहायता",
    annual_benefit_inr: Number(row.annual_benefit_inr ?? 50000),
    deadline_date: row.deadline_date ?? "Check Official Portal",
    eligible_gender: row.eligible_gender === "Female" ? "Female" : "All",
    eligible_categories: Array.isArray(row.eligible_categories)
      ? row.eligible_categories
      : ["GEN", "OBC", "EWS", "SC", "ST"],
    eligible_states: Array.isArray(row.eligible_states)
      ? row.eligible_states
      : ["ALL"],
    max_family_income_inr: Number(row.max_family_income_inr ?? 800000),
    official_url: row.official_url ?? "https://scholarships.gov.in/",
    notes_en: row.notes_en,
    notes_hi: row.notes_hi,
  };
}

/**
 * Fetches colleges, cutoffs & scholarships from Supabase, cached in Upstash Redis
 * for 10 minutes (600 seconds) with graceful fallback to Supabase/catalog defaults.
 */
export async function getLiveCatalogBundle(): Promise<
  LiveCatalogBundle & { cached: boolean }
> {
  const { data, cached } = await cacheGetOrSet<LiveCatalogBundle>(
    "live:catalog:colleges_scholarships:v4",
    600,
    querySupabaseCatalog
  );
  const safeData =
    data && Array.isArray(data.colleges) && data.colleges.length > 0
      ? data
      : await querySupabaseCatalog();
  return { ...safeData, cached: safeData === data ? cached : false };
}
