import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

interface MemoryCacheEntry {
  value: string;
  expiresAt: number;
}

const globalForRedis = globalThis as unknown as {
  __sarthiRedisCache?: Map<string, MemoryCacheEntry>;
  __sarthiRateWindow?: Map<string, number[]>;
};

function getMemoryCache(): Map<string, MemoryCacheEntry> {
  if (!globalForRedis.__sarthiRedisCache) {
    globalForRedis.__sarthiRedisCache = new Map();
  }
  return globalForRedis.__sarthiRedisCache;
}

function getMemoryRateMap(): Map<string, number[]> {
  if (!globalForRedis.__sarthiRateWindow) {
    globalForRedis.__sarthiRateWindow = new Map();
  }
  return globalForRedis.__sarthiRateWindow;
}

function getUpstashConfig() {
  const { upstashRedisRestUrl, upstashRedisRestToken } = getServerEnv();
  const isConfigured = Boolean(
    upstashRedisRestUrl &&
      upstashRedisRestToken &&
      !upstashRedisRestUrl.includes("your-upstash")
  );
  return {
    url: upstashRedisRestUrl.replace(/\/+$/, ""),
    token: upstashRedisRestToken,
    isConfigured,
  };
}

async function upstashCommand<T = unknown>(
  args: (string | number)[]
): Promise<T | null> {
  const { url, token, isConfigured } = getUpstashConfig();
  if (!isConfigured) return null;

  try {
    const res = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(2500),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T };
    return data.result ?? null;
  } catch {
    return null;
  }
}

async function upstashPipeline(
  commands: (string | number)[][]
): Promise<Array<{ result?: unknown }> | null> {
  const { url, token, isConfigured } = getUpstashConfig();
  if (!isConfigured) return null;

  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      signal: AbortSignal.timeout(2500),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
    });
    if (!res.ok) return null;
    return (await res.json()) as Array<{ result?: unknown }>;
  } catch {
    return null;
  }
}

/**
 * Hot-data cache get (Upstash Redis primary, automatic in-memory fallback).
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const mem = getMemoryCache();
  const memHit = mem.get(key);
  if (memHit) {
    if (memHit.expiresAt > Date.now()) {
      try {
        return JSON.parse(memHit.value) as T;
      } catch {
        mem.delete(key);
      }
    } else {
      mem.delete(key);
    }
  }

  const raw = await upstashCommand<string | null>(["GET", key]);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as T;
    mem.set(key, { value: raw, expiresAt: Date.now() + 60_000 });
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Hot-data cache set with TTL in seconds (default 1 hour = 3600s).
 */
export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds = 3600
): Promise<void> {
  const serialized = JSON.stringify(value);
  const mem = getMemoryCache();
  if (mem.size > 1500) {
    mem.clear();
  }
  mem.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  await upstashCommand(["SET", key, serialized, "EX", ttlSeconds]);
}

export async function cacheDel(key: string): Promise<void> {
  getMemoryCache().delete(key);
  await upstashCommand(["DEL", key]);
}

export async function cacheGetOrSet<T>(
  key: string,
  ttlSeconds: number,
  compute: () => Promise<T> | T
): Promise<{ data: T; cached: boolean }> {
  const existing = await cacheGet<T>(key);
  if (existing !== null) {
    return { data: existing, cached: true };
  }
  const fresh = await compute();
  await cacheSet(key, fresh, ttlSeconds);
  return { data: fresh, cached: false };
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
  backend: "upstash" | "memory";
}

/**
 * Sliding-window rate limiter protecting serverless routes from spikes & abuse.
 */
export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const windowStart = now - windowMs;
  const key = `rl:${identifier}`;
  const member = `${now}-${Math.random().toString(36).slice(2, 8)}`;

  const pipeline = await upstashPipeline([
    ["ZREMRANGEBYSCORE", key, 0, windowStart],
    ["ZADD", key, now, member],
    ["ZCARD", key],
    ["PEXPIRE", key, windowMs],
  ]);

  if (pipeline && typeof pipeline[2]?.result === "number") {
    const count = Number(pipeline[2].result);
    const allowed = count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - count),
      limit,
      retryAfterSeconds: allowed ? 0 : windowSeconds,
      backend: "upstash",
    };
  }

  // Graceful in-memory sliding window fallback
  const rateMap = getMemoryRateMap();
  if (rateMap.size > 5000) {
    rateMap.clear();
  }
  const recent = (rateMap.get(key) ?? []).filter((ts) => ts > windowStart);
  recent.push(now);
  rateMap.set(key, recent);

  const allowed = recent.length <= limit;
  const oldest = recent[0] ?? now;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));

  return {
    allowed,
    remaining: Math.max(0, limit - recent.length),
    limit,
    retryAfterSeconds,
    backend: "memory",
  };
}

export function getClientIdentifier(req: NextRequest, scopeKey?: string): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "local-student";
  return scopeKey ? `${scopeKey}:${ip}` : ip;
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
  lang: "en" | "hi" = "en"
) {
  const message =
    lang === "hi"
      ? `अधिक अनुरोध प्राप्त हुए। कृपया ${result.retryAfterSeconds} सेकंड बाद पुनः प्रयास करें।`
      : `High request rate detected. Please retry in ${result.retryAfterSeconds} seconds.`;

  return NextResponse.json(
    {
      error: message,
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    }
  );
}
