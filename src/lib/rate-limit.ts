/**
 * Small in-memory sliding-window rate limiter for public, unauthenticated endpoints.
 *
 * It is per server instance (state lives in this Node.js process), so it caps abuse from a
 * single client but is not a global quota. If the storefront runs on several instances,
 * move this to Redis / Upstash with the same interface.
 */

interface Bucket {
  hits: number[];
}

const MAX_TRACKED_KEYS = 5000;

const g = globalThis as unknown as { __sbRateLimit?: Map<string, Bucket> };
const store = g.__sbRateLimit ?? new Map<string, Bucket>();
if (!g.__sbRateLimit) g.__sbRateLimit = store;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

/** Records one hit for `key` and reports whether it is within `max` hits per `windowMs`. */
export function hitRateLimit(key: string, max: number, windowMs: number, now = Date.now()): RateLimitResult {
  const bucket = store.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);

  if (bucket.hits.length >= max) {
    store.set(key, bucket);
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - bucket.hits[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }

  if (!store.has(key) && store.size >= MAX_TRACKED_KEYS) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  bucket.hits.push(now);
  store.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Best-effort client IP. Trusts `x-real-ip` / the right-most `x-forwarded-for` entry, which is
 * the value appended by the closest proxy (Vercel, nginx). Without a proxy these headers are
 * client-controlled, so never use this for authentication decisions.
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

/** Test helper: clears all buckets. */
export function resetRateLimitStore(): void {
  store.clear();
}
