import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import {
  HAS_UPSTASH,
  UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_REST_URL,
} from "./env";

let redis: Redis | null = null;

export function getRedis(): Redis | null {
  if (!HAS_UPSTASH) return null;
  if (!redis) {
    redis = new Redis({
      url: UPSTASH_REDIS_REST_URL!,
      token: UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return redis;
}

export function getRatelimiter(name: string, limit: number, window: `${number} ${"s" | "m" | "h" | "d"}`) {
  const r = getRedis();
  if (!r) return null;
  return new Ratelimit({
    redis: r,
    limiter: Ratelimit.slidingWindow(limit, window),
    prefix: `ratelimit:${name}`,
    analytics: false,
  });
}

// Cache helper: stale-while-revalidate-ish. If Upstash isn't configured we
// just call the producer directly.
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  produce: () => Promise<T>,
): Promise<T> {
  const r = getRedis();
  if (!r) return produce();
  try {
    const hit = await r.get<T>(key);
    if (hit !== null && hit !== undefined) return hit;
  } catch {
    // ignore cache failures
  }
  const value = await produce();
  try {
    await r.set(key, value, { ex: ttlSeconds });
  } catch {
    // ignore cache failures
  }
  return value;
}

// ---------- search cache ----------

export async function getCachedSearch<T = unknown>(q: string): Promise<T | null> {
  const r = getRedis();
  if (!r) return null;
  try {
    return (await r.get<T>(`search:${q.toLowerCase()}`)) ?? null;
  } catch {
    return null;
  }
}

export async function setCachedSearch(q: string, value: unknown): Promise<void> {
  const r = getRedis();
  if (!r) return;
  try {
    await r.set(`search:${q.toLowerCase()}`, value, { ex: 30 });
  } catch {
    // ignore
  }
}
