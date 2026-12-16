import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email") ?? "";
    const appId = req.nextUrl.searchParams.get("appId") ?? "";

    const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
    const recentLogs: {
      id: string;
      summary: string;
      created_at: string;
    }[] = [];

    if (
      supabaseUrl &&
      supabaseServiceRoleKey &&
      !supabaseUrl.includes("your-project-id") &&
      (email || appId)
    ) {
      try {
        const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
          auth: { persistSession: false },
        });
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
            if (
              !appId ||
              rowAppId === appId ||
              msg.includes(appId)
            ) {
              recentLogs.push({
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

    return NextResponse.json({
      ok: true,
      recentLogs: recentLogs.slice(0, 6),
    });
  } catch {
    return NextResponse.json({ ok: true, recentLogs: [] });
  }
}
