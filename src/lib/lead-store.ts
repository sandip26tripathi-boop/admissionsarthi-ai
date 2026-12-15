import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { AdminLeadRecord, AutoAdmissionResult, StudentProfile } from "@/types/edupath";

// Ephemeral fallback store for serverless instances when Supabase isn't configured yet
const globalForLeads = globalThis as unknown as {
  __sarthiLeads?: AdminLeadRecord[];
};

function getMemoryLeads(): AdminLeadRecord[] {
  if (!globalForLeads.__sarthiLeads) {
    globalForLeads.__sarthiLeads = [];
  }
  return globalForLeads.__sarthiLeads;
}

export async function recordStudentLead(
  profile: StudentProfile,
  result: AutoAdmissionResult
): Promise<void> {
  const lead: AdminLeadRecord = {
    id: result.sarthiApplicationId,
    sarthi_application_id: result.sarthiApplicationId,
    full_name: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    dob: profile.dob,
    gender: profile.gender,
    state: profile.state,
    category: profile.category,
    annual_family_income_inr: profile.annual_family_income_inr ?? 0,
    class_12_status: profile.class_12_status,
    pcm_or_expected_percent:
      profile.class_12_status === "passed"
        ? profile.pcm_percent ?? 0
        : profile.class_12_expected_percent ?? 0,
    jee_status: profile.jee_status,
    jee_crl_rank: profile.jee_main_crl_rank,
    preferred_branch: profile.preferred_branches[0] ?? "CSE",
    preferred_region: profile.preferred_region,
    top_matched_college: result.top5[0]?.short_name ?? "Pending",
    created_at: new Date().toISOString(),
  };

  const memory = getMemoryLeads();
  const filtered = memory.filter(
    (l) => l.sarthi_application_id !== lead.sarthi_application_id
  );
  globalForLeads.__sarthiLeads = [lead, ...filtered].slice(0, 500);

  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
  if (
    supabaseUrl &&
    supabaseServiceRoleKey &&
    !supabaseUrl.includes("your-project-id")
  ) {
    try {
      const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false },
      });
      // Upsert into agent_logs or students if auth user exists; safe non-blocking log
      await admin.from("students").upsert(
        {
          full_name: profile.full_name,
          dob: profile.dob || "2008-01-01",
          phone: profile.phone,
          email: profile.email,
          state: profile.state || "Madhya Pradesh",
          category: profile.category || "GEN",
          gender: profile.gender || "Other",
          annual_family_income_inr: profile.annual_family_income_inr ?? 0,
          class_10_percent: profile.class_10_percent,
          class_12_expected_percent: profile.class_12_expected_percent,
          pcm_percent: profile.pcm_percent,
          jee_main_percentile: profile.jee_main_percentile,
          jee_main_crl_rank: profile.jee_main_crl_rank,
          preferred_branches: profile.preferred_branches,
          max_annual_budget_inr: profile.max_annual_budget_inr ?? 150000,
          eligible_quotas: result.unlockedQuotas,
          advisor_summary: {
            sarthi_application_id: result.sarthiApplicationId,
            top_college: result.top5[0]?.short_name ?? null,
          },
          onboarding_completed: true,
        },
        { onConflict: "email" }
      );
    } catch {
      // Do not fail user flow if optional Supabase table schema differs
    }
  }
}

export async function fetchAllLeads(): Promise<AdminLeadRecord[]> {
  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
  if (
    supabaseUrl &&
    supabaseServiceRoleKey &&
    !supabaseUrl.includes("your-project-id")
  ) {
    try {
      const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false },
      });
      const { data } = await admin
        .from("students")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000);

      if (data && data.length > 0) {
        return data.map((row: Record<string, unknown>) => {
          const summary = (row.advisor_summary as Record<string, string>) ?? {};
          return {
            id: String(row.id ?? ""),
            sarthi_application_id:
              summary.sarthi_application_id ?? String(row.id ?? "").slice(0, 12),
            full_name: String(row.full_name ?? ""),
            email: String(row.email ?? ""),
            phone: String(row.phone ?? ""),
            dob: String(row.dob ?? ""),
            gender: String(row.gender ?? ""),
            state: String(row.state ?? ""),
            category: String(row.category ?? ""),
            annual_family_income_inr: Number(row.annual_family_income_inr ?? 0),
            class_12_status: row.pcm_percent ? "passed" : "appearing",
            pcm_or_expected_percent: Number(
              row.pcm_percent ?? row.class_12_expected_percent ?? 0
            ),
            jee_status: row.jee_main_crl_rank ? "declared" : "awaited",
            jee_crl_rank: row.jee_main_crl_rank
              ? Number(row.jee_main_crl_rank)
              : null,
            preferred_branch: Array.isArray(row.preferred_branches)
              ? String(row.preferred_branches[0] ?? "")
              : "",
            preferred_region: "india",
            top_matched_college: summary.top_college ?? "",
            created_at: String(row.created_at ?? new Date().toISOString()),
          };
        });
      }
    } catch {
      // Fallback to in-memory leads
    }
  }

  return getMemoryLeads();
}
