import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getDatabasePoolingConfig, getServerEnv } from "@/lib/env";

const globalForSupabase = globalThis as unknown as {
  __sarthiAdminClient?: SupabaseClient;
  __sarthiAdminUrl?: string;
};

/**
 * Shared serverless-safe Supabase Admin client.
 * Reuses HTTP keepalive connections per lambda and tracks PgBouncer
 * Transaction Pooling configuration (`DATABASE_URL` with `?pgbouncer=true`).
 */
function sanitizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  const { supabaseUrl: rawUrl, supabaseServiceRoleKey: rawKey } = getServerEnv();
  const supabaseUrl = sanitizeSupabaseUrl(rawUrl);
  const supabaseServiceRoleKey = rawKey.trim().replace(/^['"]+|['"]+$/g, "").trim();

  if (
    !supabaseUrl ||
    !supabaseServiceRoleKey ||
    supabaseUrl.includes("your-project-id")
  ) {
    return null;
  }

  if (!/^https?:\/\//i.test(supabaseUrl)) {
    console.warn(
      "[supabase/server] Invalid Supabase URL format — must start with http:// or https://. Check NEXT_PUBLIC_SUPABASE_URL / SUPABASE_URL in Vercel env vars."
    );
    return null;
  }

  if (
    globalForSupabase.__sarthiAdminClient &&
    globalForSupabase.__sarthiAdminUrl === supabaseUrl
  ) {
    return globalForSupabase.__sarthiAdminClient;
  }

  const pooling = getDatabasePoolingConfig();
  const client = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        "x-sarthi-pooling": pooling.usesPgBouncer
          ? "pgbouncer-transaction"
          : "postgrest-keepalive",
      },
    },
  });

  globalForSupabase.__sarthiAdminClient = client;
  globalForSupabase.__sarthiAdminUrl = supabaseUrl;
  return client;
}

export function getPoolerHealthMeta() {
  const pooling = getDatabasePoolingConfig();
  return {
    transactionPoolingEnabled: pooling.usesPgBouncer,
    configuredDatabaseUrl: Boolean(pooling.databaseUrl),
    maxConnectionsPerLambda: pooling.maxPoolConnectionsPerLambda,
  };
}
