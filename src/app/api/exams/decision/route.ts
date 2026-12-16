import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { appendAgentLog } from "@/lib/lead-store";

interface ExamDecisionPayload {
  sarthiApplicationId: string;
  studentName: string;
  examCode: string;
  examName: string;
  decision: "agreed" | "skipped";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ExamDecisionPayload;
    if (!body?.examCode || !body?.decision) {
      return NextResponse.json(
        { error: "examCode and decision are required." },
        { status: 400 }
      );
    }

    const summary = `Student ${body.decision.toUpperCase()} ${body.examName} (${body.examCode}).`;
    await appendAgentLog(
      body.sarthiApplicationId || "SARTHI",
      body.studentName || "Student",
      "Exam Application Desk",
      summary
    );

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
        await admin.from("agent_logs").insert({
          agent_name: "agent_2_exam_radar",
          status: "completed",
          llm_provider: "rule_engine",
          summary_en: `${body.sarthiApplicationId}: ${summary}`,
          summary_hi: `${body.sarthiApplicationId}: ${summary}`,
          output_payload: {
            examCode: body.examCode,
            decision: body.decision,
            sarthi_application_id: body.sarthiApplicationId,
          },
        });
      } catch {
        // Safe non-blocking fallback
      }
    }

    return NextResponse.json({
      saved: true,
      examCode: body.examCode,
      decision: body.decision,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save exam decision." },
      { status: 500 }
    );
  }
}
