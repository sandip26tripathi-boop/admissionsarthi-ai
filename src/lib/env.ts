/**
 * Centralized environment variable accessors.
 * Never hardcode API keys or secrets in source files.
 */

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

export function getServerEnv() {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    groqApiKey: process.env.GROQ_API_KEY ?? "",
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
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
