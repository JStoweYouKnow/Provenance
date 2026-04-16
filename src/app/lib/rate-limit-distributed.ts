import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { checkRateLimit } from "@/app/lib/rate-limit";
import { getRateLimitConfig } from "@/app/lib/server-config";

let ratelimit: Ratelimit | null = null;
let ratelimitReady = false;

function getUpstashRatelimit(): Ratelimit | null {
  if (ratelimitReady) return ratelimit;
  ratelimitReady = true;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    ratelimit = null;
    return null;
  }
  const redis = new Redis({ url, token });
  const { windowMs, maxRequests } = getRateLimitConfig();
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(maxRequests, `${windowSec} s`),
    prefix: "provenance",
  });
  return ratelimit;
}

/**
 * Prefer Upstash when UPSTASH_* is set (shared across instances); otherwise in-memory limiter.
 */
export async function consumeRateLimit(key: string): Promise<{ allowed: boolean }> {
  const distributed = getUpstashRatelimit();
  if (distributed) {
    const { success } = await distributed.limit(key);
    return { allowed: success };
  }
  const { windowMs, maxRequests } = getRateLimitConfig();
  return checkRateLimit(key, windowMs, maxRequests);
}
