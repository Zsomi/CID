/**
 * Egyszerű, folyamaton belüli fix-ablakos rate limiter.
 *
 * Figyelem: a számlálók a Node folyamat memóriájában élnek, ezért több
 * instance (pl. Vercel szerverless) esetén instance-onként érvényesek. Ez
 * a bejelentkezési végpont melegítését és a véletlen túlterhelést fogja meg,
 * nem helyettesít elosztott limiter (Redis) éles, nagy forgalmú üzemnél.
 */

export type RateLimitOptions = {
  limit: number;
  windowMs: number;
  now?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterMs: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, Bucket>();

function pruneExpired(now: number) {
  if (buckets.size <= MAX_BUCKETS) return;

  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): RateLimitResult {
  const now = options.now ?? Date.now();
  const limit = Math.max(1, Math.floor(options.limit));
  const windowMs = Math.max(1, Math.floor(options.windowMs));

  pruneExpired(now);

  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt, retryAfterMs: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterMs: Math.max(0, existing.resetAt - now),
    };
  }

  existing.count += 1;

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterMs: 0,
  };
}

/** Tesztekhez és adminisztratív újraindításhoz. */
export function resetRateLimit(key?: string) {
  if (key === undefined) {
    buckets.clear();
    return;
  }
  buckets.delete(key);
}
