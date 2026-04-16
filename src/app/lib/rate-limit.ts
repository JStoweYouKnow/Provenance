/**
 * In-memory sliding-window rate limiter (per process).
 * For multi-instance production deployments, enforce limits at the edge (CDN / API gateway) or use Redis.
 */

const buckets = new Map<string, number[]>();
const MAX_TRACKED_IPS = 50_000;

function pruneBucket(timestamps: number[], windowMs: number, now: number): number[] {
  return timestamps.filter((t) => now - t < windowMs);
}

export function checkRateLimit(
  clientKey: string,
  windowMs: number,
  maxRequests: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  let timestamps = buckets.get(clientKey);
  if (!timestamps) {
    timestamps = [];
    buckets.set(clientKey, timestamps);
  }

  const pruned = pruneBucket(timestamps, windowMs, now);
  if (pruned.length >= maxRequests) {
    buckets.set(clientKey, pruned);
    return { allowed: false, remaining: 0 };
  }

  pruned.push(now);
  buckets.set(clientKey, pruned);

  if (buckets.size > MAX_TRACKED_IPS) {
    const toDrop = buckets.size - Math.floor(MAX_TRACKED_IPS * 0.8);
    let i = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      i += 1;
      if (i >= toDrop) break;
    }
  }

  return { allowed: true, remaining: maxRequests - pruned.length };
}
