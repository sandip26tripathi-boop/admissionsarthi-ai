import { NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileVerifyResult {
  ok: boolean;
  skipped?: boolean;
  error_en?: string;
  error_hi?: string;
}

export function extractClientIp(req: NextRequest): string | undefined {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || undefined;
  return req.headers.get("cf-connecting-ip") ?? undefined;
}

/**
 * Verifies a Cloudflare Turnstile token on the server using TURNSTILE_SECRET_KEY.
 * When TURNSTILE_SECRET_KEY is configured, missing or failed tokens are rejected.
 */
export async function verifyTurnstileToken({
  token,
  req,
}: {
  token?: string | null;
  req: NextRequest;
}): Promise<TurnstileVerifyResult> {
  const { turnstileSecretKey } = getServerEnv();
  if (!turnstileSecretKey || turnstileSecretKey.includes("your_")) {
    return { ok: true, skipped: true };
  }

  const trimmed = (token ?? "").trim();
  if (!trimmed) {
    return {
      ok: false,
      error_en:
        "Security verification check did not complete. Please wait a second and try again.",
      error_hi:
        "सुरक्षा सत्यापन पूरा नहीं हो सका। कृपया एक क्षण प्रतीक्षा करें और पुनः प्रयास करें।",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", turnstileSecretKey);
    formData.set("response", trimmed);
    const ip = extractClientIp(req);
    if (ip) {
      formData.set("remoteip", ip);
    }

    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      signal: AbortSignal.timeout(6000),
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    if (!res.ok) {
      return {
        ok: false,
        error_en:
          "Security check timed out or could not be verified. Please retry.",
        error_hi:
          "सुरक्षा सत्यापन सत्यापित नहीं हो सका। कृपया पेज रीफ्रेश कर पुनः प्रयास करें।",
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      return {
        ok: false,
        error_en:
          "Security check expired or failed verification. Please try again.",
        error_hi:
          "सुरक्षा सत्यापन समाप्त हो गया या असफल रहा। कृपया पुनः प्रयास करें।",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error_en:
        "Unable to verify security check right now. Please try again shortly.",
      error_hi:
        "अभी सुरक्षा सत्यापन पूरा नहीं हो पा रहा है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।",
    };
  }
}
