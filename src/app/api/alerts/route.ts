import { NextRequest, NextResponse } from "next/server";
import { cacheGetOrSet } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  getCollegeCommunications,
  getExamCalendarStore,
  getExamCalendarUpdatedAt,
} from "@/lib/lead-store";

export interface StoredLiveAlertRow {
  id: string;
  agent_source: string;
  category: "action_required" | "admit_radar" | "outreach_seat";
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
  action_type?: "open_form" | "upload_roll" | "review_offer";
  action_target?: string | null;
  created_at: string;
}

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email") ?? "";
    const appId = req.nextUrl.searchParams.get("appId") ?? "";

    const { data: alertPayload } = await cacheGetOrSet(
      `alerts:logs:${appId || email || "anon"}`,
      60,
      async () => {
        const recentLogs: {
          id: string;
          summary: string;
          created_at: string;
        }[] = [];
        let liveAlerts: StoredLiveAlertRow[] = [];

        const admin = createSupabaseAdminClient();
        if (admin && (email || appId)) {
          try {
            const [logsRes, slaRes] = await Promise.all([
              admin
                .from("agent_logs")
                .select("id, summary_en, created_at, output_payload")
                .order("created_at", { ascending: false })
                .limit(20),
              appId
                ? admin
                    .from("student_live_alerts")
                    .select(
                      "id, agent_source, category, title_en, title_hi, body_en, body_hi, action_type, action_target, created_at"
                    )
                    .eq("sarthi_id", appId)
                    .order("created_at", { ascending: false })
                    .limit(10)
                : Promise.resolve({ data: null }),
            ]);

            if (logsRes.data) {
              for (const row of logsRes.data) {
                const payload =
                  (row.output_payload as Record<string, unknown>) ?? {};
                const rowAppId = String(payload.sarthi_application_id ?? "");
                const msg = String(row.summary_en ?? "");
                if (!appId || rowAppId === appId || msg.includes(appId)) {
                  recentLogs.push({
                    id: String(row.id),
                    summary: msg,
                    created_at: String(row.created_at),
                  });
                }
              }
            }

            if (slaRes.data && Array.isArray(slaRes.data)) {
              liveAlerts = slaRes.data as StoredLiveAlertRow[];
            }
          } catch {
            // Non-blocking fallback
          }
        }
        return {
          recentLogs: recentLogs.slice(0, 6),
          liveAlerts,
        };
      }
    );

    const { data: liveCalendar } = await cacheGetOrSet(
      "exam:calendar:v1",
      3600,
      () => getExamCalendarStore()
    );
    const communications = await getCollegeCommunications(appId || undefined);
    const calendarUpdatedAt = getExamCalendarUpdatedAt();

    return NextResponse.json({
      ok: true,
      recentLogs: alertPayload.recentLogs,
      liveAlerts: alertPayload.liveAlerts,
      communications,
      liveCalendar,
      calendarUpdatedAt,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      recentLogs: [],
      liveAlerts: [],
      communications: [],
      liveCalendar: getExamCalendarStore(),
      calendarUpdatedAt: getExamCalendarUpdatedAt(),
    });
  }
}
