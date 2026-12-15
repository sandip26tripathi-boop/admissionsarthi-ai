import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { studentId?: string };
    const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();

    let supabaseWiped = false;

    if (
      body?.studentId &&
      supabaseUrl &&
      supabaseServiceRoleKey &&
      !supabaseUrl.includes("your-project-id")
    ) {
      const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false },
      });

      await admin
        .from("applications_and_emails")
        .delete()
        .eq("student_id", body.studentId);
      await admin.from("agent_logs").delete().eq("student_id", body.studentId);
      await admin.from("documents").delete().eq("student_id", body.studentId);
      await admin.from("students").delete().eq("id", body.studentId);

      const { data: files } = await admin.storage
        .from("student-documents")
        .list(body.studentId);
      if (files && files.length > 0) {
        const paths = files.map((f) => `${body.studentId}/${f.name}`);
        await admin.storage.from("student-documents").remove(paths);
      }
      supabaseWiped = true;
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
