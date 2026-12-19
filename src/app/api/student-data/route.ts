import { NextRequest, NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebase/server";
import { cacheDel } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const body = (await req.json().catch(() => ({}))) as {
      firebase_uid?: string;
      idToken?: string;
      sarthiApplicationId?: string;
    };

    const idToken = bearerToken || body.idToken || "";
    const requestedUid = body.firebase_uid?.trim() || "";

    if (!idToken) {
      return NextResponse.json(
        { error: "Authentication token is required to delete student data." },
        { status: 401 }
      );
    }

    let verifiedUid: string | null = null;
    const decodedFirebase = await verifyFirebaseIdToken(idToken);
    if (decodedFirebase) {
      if (requestedUid && decodedFirebase.uid !== requestedUid) {
        return NextResponse.json(
          { error: "Token UID does not match requested firebase_uid." },
          { status: 403 }
        );
      }
      verifiedUid = decodedFirebase.uid;
    } else {
      // Fallback: verify active Supabase user JWT if signed in via Supabase Auth
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data, error } = await admin.auth.getUser(idToken);
        if (!error && data.user) {
          if (requestedUid && data.user.id !== requestedUid) {
            return NextResponse.json(
              { error: "Authenticated user does not match requested UID." },
              { status: 403 }
            );
          }
          verifiedUid = data.user.id;
        }
      }
    }

    if (!verifiedUid) {
      return NextResponse.json(
        { error: "Invalid or expired authentication token." },
        { status: 401 }
      );
    }

    const admin = createSupabaseAdminClient();
    let deletedProfiles = 0;
    let deletedReports = 0;

    if (admin) {
      const [reportsRes, profilesRes] = await Promise.all([
        admin
          .from("saved_reports")
          .delete({ count: "exact" })
          .eq("firebase_uid", verifiedUid),
        admin
          .from("student_profiles")
          .delete({ count: "exact" })
          .eq("firebase_uid", verifiedUid),
      ]);

      deletedReports = reportsRes.count ?? 0;
      deletedProfiles = profilesRes.count ?? 0;

      if (body.sarthiApplicationId) {
        await Promise.allSettled([
          admin
            .from("student_live_alerts")
            .delete()
            .eq("sarthi_id", body.sarthiApplicationId),
          admin
            .from("counselling_matrix")
            .delete()
            .eq("sarthi_id", body.sarthiApplicationId),
          admin
            .from("application_pipeline")
            .delete()
            .eq("sarthi_id", body.sarthiApplicationId),
          admin
            .from("verified_documents")
            .delete()
            .eq("sarthi_id", body.sarthiApplicationId),
        ]);
        await cacheDel(`alerts:logs:${body.sarthiApplicationId}`);
      }
    }

    return NextResponse.json({
      deleted: true,
      firebase_uid: verifiedUid,
      deletedProfiles,
      deletedReports,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to permanently delete student data." },
      { status: 500 }
    );
  }
}
