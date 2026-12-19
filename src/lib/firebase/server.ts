import { createVerify } from "node:crypto";
import { getServerEnv } from "@/lib/env";

const GOOGLE_X509_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export interface VerifiedFirebaseToken {
  uid: string;
  email?: string;
  name?: string;
  projectId: string;
}

const globalCertCache = globalThis as unknown as {
  __sarthiFirebaseCerts?: {
    certs: Record<string, string>;
    expiresAt: number;
  };
};

function decodeBase64UrlToString(b64Url: string): string {
  const padded = b64Url.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64").toString("utf8");
}

function decodeBase64UrlToBuffer(b64Url: string): Buffer {
  const padded = b64Url.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64");
}

async function getGoogleFirebaseCerts(): Promise<Record<string, string> | null> {
  const now = Date.now();
  if (
    globalCertCache.__sarthiFirebaseCerts &&
    globalCertCache.__sarthiFirebaseCerts.expiresAt > now
  ) {
    return globalCertCache.__sarthiFirebaseCerts.certs;
  }

  try {
    const res = await fetch(GOOGLE_X509_CERTS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const certs = (await res.json()) as Record<string, string>;
    const cacheControl = res.headers.get("cache-control") ?? "";
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
    globalCertCache.__sarthiFirebaseCerts = {
      certs,
      expiresAt: now + Math.max(60, maxAgeSec) * 1000,
    };
    return certs;
  } catch {
    return null;
  }
}

/**
 * Cryptographically verifies a Firebase Auth ID token (RS256) on the server
 * against Google's X.509 public certificates + standard claim checks.
 * Never skips signature validation.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseToken | null> {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    name?: string;
  };

  try {
    header = JSON.parse(decodeBase64UrlToString(headerB64));
    payload = JSON.parse(decodeBase64UrlToString(payloadB64));
  } catch {
    return null;
  }

  if (header.alg !== "RS256" || !header.kid) return null;
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    return null;
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    return null;
  }

  const { firebaseProjectId } = getServerEnv();
  const projectId = firebaseProjectId || payload.aud || "";
  if (!projectId) return null;

  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}`
  ) {
    return null;
  }

  const certs = await getGoogleFirebaseCerts();
  const certPem = certs?.[header.kid];
  if (!certPem) return null;

  try {
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureValid = verifier.verify(
      certPem,
      decodeBase64UrlToBuffer(signatureB64)
    );
    if (!signatureValid) return null;
  } catch {
    return null;
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    name: typeof payload.name === "string" ? payload.name : undefined,
    projectId,
  };
}
