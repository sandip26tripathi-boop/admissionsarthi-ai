import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseEnv, getServerEnv } from "@/lib/env";
import { fetchAdminSystemHealth } from "@/lib/lead-store";
import { getPoolerHealthMeta } from "@/lib/supabase/server";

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
    const emailParam = request.nextUrl.searchParams
      .get("adminEmail")
      ?.toLowerCase();
    if (emailParam !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: "Unauthorized. Restricted to ask.sandeepktripathi@gmail.com." },
        { status: 403 }
      );
    }
  }

  const { stats, calendar } = await fetchAdminSystemHealth();
  const serverEnv = getServerEnv();
  const pooling = getPoolerHealthMeta();

  return NextResponse.json({
    stats,
    infra: {
      redisEnabled: Boolean(
        serverEnv.upstashRedisRestUrl && serverEnv.upstashRedisRestToken
      ),
      pgBouncerEnabled: pooling.transactionPoolingEnabled,
      aiKeyPoolSize:
        serverEnv.groqApiKeys.length +
        serverEnv.geminiApiKeys.length +
        serverEnv.openRouterApiKeys.length,
    },
    calendar,
  });
}
