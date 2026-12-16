/**
 * Centralized environment variable accessors.
 * Never hardcode API keys or secrets in source files.
 */

function parseKeyPool(multiValue?: string, singleValue?: string): string[] {
  const combined = [multiValue ?? "", singleValue ?? ""]
    .join(",")
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0 && !k.includes("your_"));
  return Array.from(new Set(combined));
}

export function getPublicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

export function getPublicPaymentConfig() {
  const rawFee = Number(process.env.NEXT_PUBLIC_SERVICE_FEE_INR ?? "299");
  return {
    enablePayment: process.env.NEXT_PUBLIC_ENABLE_PAYMENT === "true",
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
    serviceFeeInr: Number.isFinite(rawFee) && rawFee > 0 ? rawFee : 299,
  };
}

export function getDatabasePoolingConfig() {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const poolerUrl = process.env.SUPABASE_POOLER_URL ?? databaseUrl;
  const usesPgBouncer =
    poolerUrl.includes("pgbouncer=true") || poolerUrl.includes(":6543");
  return {
    databaseUrl,
    poolerUrl,
    usesPgBouncer,
    transactionMode: true,
    maxPoolConnectionsPerLambda: 1,
  };
}

export function getServerEnv() {
  const groqKeys = parseKeyPool(
    process.env.GROQ_API_KEYS,
    process.env.GROQ_API_KEY
  );
  const geminiKeys = parseKeyPool(
    process.env.GEMINI_API_KEYS,
    process.env.GEMINI_API_KEY
  );
  const openRouterKeys = parseKeyPool(
    process.env.OPENROUTER_API_KEYS,
    process.env.OPENROUTER_API_KEY
  );

  return {
    supabaseUrl:
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "",
    supabaseAnonKey:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.SUPABASE_ANON_KEY ??
      "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    databaseUrl: process.env.DATABASE_URL ?? "",
    groqApiKey: groqKeys[0] ?? "",
    geminiApiKey: geminiKeys[0] ?? "",
    openRouterApiKey: openRouterKeys[0] ?? "",
    groqApiKeys: groqKeys,
    geminiApiKeys: geminiKeys,
    openRouterApiKeys: openRouterKeys,
    upstashRedisRestUrl: process.env.UPSTASH_REDIS_REST_URL ?? "",
    upstashRedisRestToken: process.env.UPSTASH_REDIS_REST_TOKEN ?? "",
    qstashToken: process.env.QSTASH_TOKEN ?? "",
    cronSecret: process.env.CRON_SECRET ?? "",
    digilockerClientId: process.env.DIGILOCKER_CLIENT_ID ?? "",
    digilockerClientSecret: process.env.DIGILOCKER_CLIENT_SECRET ?? "",
    digilockerRedirectUri:
      process.env.DIGILOCKER_REDIRECT_URI ??
      "https://admissionsarthi-ai.vercel.app/api/digilocker/callback",
    resendApiKey: process.env.RESEND_API_KEY ?? "",
    resendFromEmail:
      process.env.RESEND_FROM_EMAIL ?? "admissions@admissionsarthi.in",
    whatsappWebhookUrl: process.env.WHATSAPP_WEBHOOK_URL ?? "",
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
    appUrl:
      process.env.NEXT_PUBLIC_APP_URL ?? "https://admissionsarthi-ai.vercel.app",
  };
}
