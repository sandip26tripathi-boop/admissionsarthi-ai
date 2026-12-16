import { NextRequest, NextResponse } from "next/server";
import { cacheDel } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      studentId?: string;
      sarthiApplicationId?: string;
    };
    const admin = createSupabaseAdminClient();
    let supabaseWiped = false;

    if (admin) {
      if (body?.studentId) {
        await Promise.allSettled([
          admin.from("applications_and_emails").delete().eq("student_id", body.studentId),
          admin.from("agent_logs").delete().eq("student_id", body.studentId),
          admin.from("documents").delete().eq("student_id", body.studentId),
          admin.from("students").delete().eq("id", body.studentId),
        ]);

        const { data: files } = await admin.storage
          .from("student-documents")
          .list(body.studentId);
        if (files && files.length > 0) {
          const paths = files.map((f) => `${body.studentId}/${f.name}`);
          await admin.storage.from("student-documents").remove(paths);
        }
        supabaseWiped = true;
      }

      if (body?.sarthiApplicationId) {
        await Promise.allSettled([
          admin.from("student_live_alerts").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("final_reporting").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("counselling_matrix").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("application_pipeline").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("verified_documents").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("student_profiles").delete().eq("sarthi_id", body.sarthiApplicationId),
          admin.from("submitted_applications").delete().eq("sarthi_application_id", body.sarthiApplicationId),
          admin.from("college_communications").delete().eq("sarthi_application_id", body.sarthiApplicationId),
        ]);
        await cacheDel(`alerts:logs:${body.sarthiApplicationId}`);
        await cacheDel(`payment:receipt:${body.sarthiApplicationId}`);
        supabaseWiped = true;
      }
    }

    return NextResponse.json({
      wiped: true,
      supabaseWiped,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to wipe student records." },
      { status: 500 }
    );
  }
}
