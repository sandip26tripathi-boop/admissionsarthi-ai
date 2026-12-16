import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { DEFAULT_EXAM_CALENDAR } from "@/lib/mock-data";
import {
  AdminAgentLogRecord,
  AdminLeadRecord,
  AutoAdmissionResult,
  CollegeCommunicationRecord,
  ExamCalendarEntry,
  StudentProfile,
} from "@/types/edupath";

const globalForStore = globalThis as unknown as {
  __sarthiLeads?: AdminLeadRecord[];
  __sarthiLogs?: AdminAgentLogRecord[];
  __sarthiCalendar?: ExamCalendarEntry[];
  __sarthiCalendarUpdatedAt?: string;
  __sarthiComms?: CollegeCommunicationRecord[];
};

function getMemoryLeads(): AdminLeadRecord[] {
  if (!globalForStore.__sarthiLeads) globalForStore.__sarthiLeads = [];
  return globalForStore.__sarthiLeads;
}

function getMemoryLogs(): AdminAgentLogRecord[] {
  if (!globalForStore.__sarthiLogs) globalForStore.__sarthiLogs = [];
  return globalForStore.__sarthiLogs;
}

export function getExamCalendarStore(): ExamCalendarEntry[] {
  if (!globalForStore.__sarthiCalendar) {
    globalForStore.__sarthiCalendar = [...DEFAULT_EXAM_CALENDAR];
  }
  return globalForStore.__sarthiCalendar;
}

export function getExamCalendarUpdatedAt(): string {
  if (!globalForStore.__sarthiCalendarUpdatedAt) {
    globalForStore.__sarthiCalendarUpdatedAt = new Date().toISOString();
  }
  return globalForStore.__sarthiCalendarUpdatedAt;
}

export function updateExamCalendarEntry(
  updated: ExamCalendarEntry
): ExamCalendarEntry[] {
  const current = getExamCalendarStore();
  const exists = current.some((e) => e.id === updated.id);
  const next = exists
    ? current.map((e) => (e.id === updated.id ? updated : e))
    : [updated, ...current];
  globalForStore.__sarthiCalendar = next;
  globalForStore.__sarthiCalendarUpdatedAt = new Date().toISOString();
  return next;
}

function getMemoryComms(): CollegeCommunicationRecord[] {
  if (!globalForStore.__sarthiComms) globalForStore.__sarthiComms = [];
  return globalForStore.__sarthiComms;
}

export async function recordCollegeCommunication(
  record: CollegeCommunicationRecord
): Promise<void> {
  globalForStore.__sarthiComms = [record, ...getMemoryComms()].slice(0, 500);

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("college_communications").insert({
        sarthi_application_id: record.sarthi_application_id,
        student_email: record.student_email ?? null,
        college_id: record.college_id,
        college_name: record.college_name,
        recipient_email: record.recipient_email,
        direction: record.direction,
        stage: record.stage,
        subject: record.subject,
        message_body: record.message_body,
        offer_summary: record.offer_summary ?? null,
        net_payable_fee_inr: record.net_payable_fee_inr ?? null,
        requires_parent_approval: record.requires_parent_approval,
      });
    } catch {
      // Non-blocking fallback
    }
  }
}

export async function getCollegeCommunications(
  appId?: string
): Promise<CollegeCommunicationRecord[]> {
  let records = getMemoryComms();

  const admin = createSupabaseAdminClient();
  if (admin && appId) {
    try {
      const { data } = await admin
        .from("college_communications")
        .select("*")
        .eq("sarthi_application_id", appId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (data && data.length > 0) {
        records = data as CollegeCommunicationRecord[];
      }
    } catch {
      // Non-blocking fallback
    }
  }

  return appId
    ? records.filter((r) => r.sarthi_application_id === appId)
    : records;
}

export function getLeadsSnapshot(): AdminLeadRecord[] {
  return getMemoryLeads();
}

export async function appendAgentLog(
  sarthiApplicationId: string,
  studentName: string,
  agentName: string,
  summary: string,
  status = "completed"
): Promise<void> {
  const createdAt = new Date().toISOString();
  const entry: AdminAgentLogRecord = {
    id: `${sarthiApplicationId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sarthi_application_id: sarthiApplicationId,
    student_name: studentName,
    agent_name: agentName,
    status,
    summary,
    created_at: createdAt,
  };
  globalForStore.__sarthiLogs = [entry, ...getMemoryLogs()].slice(0, 1000);
}

export async function recordStudentLead(
  profile: StudentProfile,
  result: AutoAdmissionResult,
  docsCount = 1
): Promise<void> {
  const createdAt = new Date().toISOString();

  const lead: AdminLeadRecord = {
    id: result.sarthiApplicationId,
    sarthi_application_id: result.sarthiApplicationId,
    full_name: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    parent_phone: profile.parent_phone,
    parent_email: profile.parent_email,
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
    preferred_branches: profile.preferred_branches.join(", "),
    preferred_region: profile.preferred_region,
    top_matched_college:
      result.mode === "exam_prep"
        ? "Exam Prep Mode (Awaiting Result)"
        : result.top5[0]?.short_name ?? "Pending",
    docs_count: docsCount,
    dpdp_consent: profile.dpdp_consent,
    created_at: createdAt,
  };

  const memoryLeads = getMemoryLeads().filter(
    (l) => l.sarthi_application_id !== lead.sarthi_application_id
  );
  globalForStore.__sarthiLeads = [lead, ...memoryLeads].slice(0, 500);

  const newLogs: AdminAgentLogRecord[] = result.proofLogs.map((log, i) => ({
    id: `${result.sarthiApplicationId}-log-${i + 1}`,
    sarthi_application_id: result.sarthiApplicationId,
    student_name: profile.full_name,
    agent_name: log.engine,
    status: log.status,
    summary: log.action_en,
    created_at: createdAt,
  }));
  globalForStore.__sarthiLogs = [...newLogs, ...getMemoryLogs()].slice(0, 1000);

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      await admin.from("students").upsert(
        {
          sarthi_id: result.sarthiApplicationId,
          full_name: profile.full_name,
          dob: profile.dob || "2008-01-01",
          phone: profile.phone,
          email: profile.email,
          state: profile.state || "Madhya Pradesh",
          category: profile.category === "OBC-NCL" ? "OBC" : profile.category || "GEN",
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
            mode: result.mode,
            parent_phone: profile.parent_phone,
            parent_email: profile.parent_email,
            top_college: lead.top_matched_college,
            dpdp_consent: profile.dpdp_consent,
            docs_count: docsCount,
          },
          onboarding_completed: true,
        },
        { onConflict: "email" }
      );
    } catch {
      // Safe fallback
    }
  }
}

export async function fetchAdminControlData(): Promise<{
  leads: AdminLeadRecord[];
  logs: AdminAgentLogRecord[];
  calendar: ExamCalendarEntry[];
}> {
  const admin = createSupabaseAdminClient();
  let leads = getMemoryLeads();
  let logs = getMemoryLogs();
  const calendar = getExamCalendarStore();

  if (admin) {
    try {
      const [{ data: studentRows }, { data: logRows }] = await Promise.all([
        admin
          .from("students")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000),
        admin
          .from("agent_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);

      if (studentRows && studentRows.length > 0) {
        leads = studentRows.map((row: Record<string, unknown>) => {
          const summary = (row.advisor_summary as Record<string, unknown>) ?? {};
          return {
            id: String(row.id ?? ""),
            sarthi_application_id: String(
              summary.sarthi_application_id ?? String(row.id ?? "").slice(0, 12)
            ),
            full_name: String(row.full_name ?? ""),
            email: String(row.email ?? ""),
            phone: String(row.phone ?? ""),
            parent_phone: String(summary.parent_phone ?? ""),
            parent_email: String(summary.parent_email ?? ""),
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
            preferred_branches: Array.isArray(row.preferred_branches)
              ? row.preferred_branches.join(", ")
              : "",
            preferred_region: "india",
            top_matched_college: String(summary.top_college ?? ""),
            docs_count: Number(summary.docs_count ?? 0),
            dpdp_consent: Boolean(summary.dpdp_consent ?? true),
            created_at: String(row.created_at ?? new Date().toISOString()),
          };
        });
      }

      if (logRows && logRows.length > 0) {
        logs = logRows.map((row: Record<string, unknown>) => {
          const payload = (row.output_payload as Record<string, unknown>) ?? {};
          return {
            id: String(row.id ?? ""),
            sarthi_application_id: String(
              payload.sarthi_application_id ?? "SARTHI"
            ),
            student_name: String(row.student_id ?? "Verified Student"),
            agent_name: String(payload.engine ?? row.agent_name ?? "Agent"),
            status: String(row.status ?? "completed"),
            summary: String(row.summary_en ?? ""),
            created_at: String(row.created_at ?? new Date().toISOString()),
          };
        });
      }
    } catch {
      // Safe fallback
    }
  }

  return { leads, logs, calendar };
}

export interface AdminSystemHealthStats {
  totalActiveStudents: number;
  verifiedDocuments: number;
  automatedAlertsSent: number;
  agentExecutionsCount: number;
}

/**
 * Zero-Manual-Outreach: Returns read-only aggregate system health counters ONLY
 * (never exposes individual student phone/email CSV exports for manual calling).
 */
export async function fetchAdminSystemHealth(): Promise<{
  stats: AdminSystemHealthStats;
  calendar: ExamCalendarEntry[];
}> {
  const calendar = getExamCalendarStore();
  let totalActiveStudents = getMemoryLeads().length;
  let verifiedDocuments = getMemoryLeads().reduce(
    (sum, l) => sum + Math.max(0, l.docs_count),
    0
  );
  let automatedAlertsSent = getMemoryComms().length;
  let agentExecutionsCount = getMemoryLogs().length;

  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      const [studentsRes, docsRes, alertsRes, logsRes] = await Promise.all([
        admin.from("students").select("*", { count: "exact", head: true }),
        admin
          .from("verified_documents")
          .select("*", { count: "exact", head: true })
          .eq("doc_verification_status", "verified"),
        admin
          .from("student_live_alerts")
          .select("*", { count: "exact", head: true }),
        admin.from("agent_logs").select("*", { count: "exact", head: true }),
      ]);

      if (typeof studentsRes.count === "number") {
        totalActiveStudents = Math.max(totalActiveStudents, studentsRes.count);
      }
      if (typeof docsRes.count === "number") {
        verifiedDocuments = Math.max(verifiedDocuments, docsRes.count);
      }
      if (typeof alertsRes.count === "number") {
        automatedAlertsSent = Math.max(automatedAlertsSent, alertsRes.count);
      }
      if (typeof logsRes.count === "number") {
        agentExecutionsCount = Math.max(agentExecutionsCount, logsRes.count);
      }
    } catch {
      // Graceful fallback before new tables are migrated
    }
  }

  return {
    stats: {
      totalActiveStudents,
      verifiedDocuments,
      automatedAlertsSent: Math.max(automatedAlertsSent, agentExecutionsCount),
      agentExecutionsCount,
    },
    calendar,
  };
}
