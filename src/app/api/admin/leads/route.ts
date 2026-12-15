import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@/lib/env";
import { fetchAllLeads } from "@/lib/lead-store";

const ADMIN_EMAIL = "ask.sandeepktripathi@gmail.com";

export async function GET(request: NextRequest) {
  const { url, anonKey, isConfigured } = getPublicSupabaseEnv();

  if (isConfigured) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {},
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: "Unauthorized. Restricted to admin email." },
        { status: 403 }
      );
    }
  } else {
    // When Supabase Auth isn't configured yet, require explicit ?adminEmail=ask.sandeepktripathi@gmail.com
    const emailParam = request.nextUrl.searchParams.get("adminEmail")?.toLowerCase();
    if (emailParam !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: "Unauthorized. Restricted to ask.sandeepktripathi@gmail.com." },
        { status: 403 }
      );
    }
  }

  const leads = await fetchAllLeads();
  return NextResponse.json({ leads });
}
