import { NextRequest, NextResponse } from "next/server";
import { cacheGetOrSet } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  getCollegeCommunications,
  getExamCalendarStore,
  getExamCalendarUpdatedAt,
} from "@/lib/lead-store";

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email") ?? "";
    const appId = req.nextUrl.searchParams.get("appId") ?? "";

    const { data: recentLogs } = await cacheGetOrSet(
      `alerts:logs:${appId || email || "anon"}`,
      120,
      async () => {
        const logs: {
          id: string;
          summary: string;
          created_at: string;
        }[] = [];

        const admin = createSupabaseAdminClient();
        if (admin && (email || appId)) {
          try {
            const { data } = await admin
              .from("agent_logs")
              .select("id, summary_en, created_at, output_payload")
              .order("created_at", { ascending: false })
              .limit(20);

            if (data) {
              for (const row of data) {
                const payload =
                  (row.output_payload as Record<string, unknown>) ?? {};
                const rowAppId = String(payload.sarthi_application_id ?? "");
                const msg = String(row.summary_en ?? "");
                if (!appId || rowAppId === appId || msg.includes(appId)) {
                  logs.push({
                    id: String(row.id),
                    summary: msg,
                    created_at: String(row.created_at),
                  });
                }
              }
            }
          } catch {
            // Non-blocking fallback
          }
        }
        return logs.slice(0, 6);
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
      recentLogs,
      communications,
      liveCalendar,
      calendarUpdatedAt,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      recentLogs: [],
      communications: [],
      liveCalendar: getExamCalendarStore(),
      calendarUpdatedAt: getExamCalendarUpdatedAt(),
    });
  }
}
