import { NextRequest, NextResponse } from "next/server";

/**
 * Minimal in-memory sliding-window rate limiter.
 *
 * Not multi-instance safe — for this app we run a single Node process,
 * so a Map keyed by `bucket:identifier` is plenty. If the app ever moves
 * to multiple instances, swap this out for Redis / Upstash.
 */

type Entry = { hits: number[]; blockedUntil?: number };

const store: Map<string, Entry> = new Map();

// Occasional sweep to drop stale keys so the map doesn't grow forever.
let lastSweep = 0;
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, v] of store.entries()) {
    const lastHit = v.hits[v.hits.length - 1] ?? 0;
    if (
      (!v.blockedUntil || v.blockedUntil < now) &&
      now - lastHit > 10 * 60_000
    ) {
      store.delete(k);
    }
  }
}

export type RateLimitOptions = {
  /** Logical name of the bucket — e.g. "auth:login". */
  bucket: string;
  /** Max hits allowed in `windowMs`. */
  limit: number;
  /** Sliding-window length in ms. */
  windowMs: number;
  /**
   * After a limit breach, block further hits for this long.
   * Defaults to `windowMs`.
   */
  blockMs?: number;
};

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
  resetInMs: number;
};

function identify(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

export function rateLimit(
  req: NextRequest,
  opts: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const ip = identify(req);
  const key = `${opts.bucket}:${ip}`;
  const windowStart = now - opts.windowMs;

  const entry = store.get(key) ?? { hits: [] };

  if (entry.blockedUntil && entry.blockedUntil > now) {
    const retryAfter = Math.ceil((entry.blockedUntil - now) / 1000);
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: retryAfter,
      resetInMs: entry.blockedUntil - now,
    };
  }

  // Drop hits older than the window.
  entry.hits = entry.hits.filter((t) => t >= windowStart);

  if (entry.hits.length >= opts.limit) {
    entry.blockedUntil = now + (opts.blockMs ?? opts.windowMs);
    store.set(key, entry);
    const retryAfter = Math.ceil((opts.blockMs ?? opts.windowMs) / 1000);
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: retryAfter,
      resetInMs: opts.blockMs ?? opts.windowMs,
    };
  }

  entry.hits.push(now);
  store.set(key, entry);

  return {
    ok: true,
    remaining: Math.max(0, opts.limit - entry.hits.length),
    retryAfterSeconds: 0,
    resetInMs: opts.windowMs,
  };
}

/**
 * Convenience: apply limit and return the 429 response if breached, or null
 * to let the route continue.
 */
export function rateLimitOrResponse(
  req: NextRequest,
  opts: RateLimitOptions,
  message = "Too many requests. Please slow down.",
): NextResponse | null {
  const r = rateLimit(req, opts);
  if (r.ok) return null;
  const res = NextResponse.json(
    {
      error: `${message} Try again in ${r.retryAfterSeconds}s.`,
      retryAfter: r.retryAfterSeconds,
    },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(r.retryAfterSeconds));
  res.headers.set("X-RateLimit-Limit", String(opts.limit));
  res.headers.set("X-RateLimit-Remaining", "0");
  return res;
}
