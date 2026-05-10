import type { NextRequest } from "next/server";

/**
 * Lightweight CSRF defense via Origin / Referer matching.
 *
 * For any state-changing request (POST/PUT/PATCH/DELETE) we require the
 * Origin header (preferred — modern browsers always send it for these) or
 * the Referer header to start with the same origin we're serving from.
 * SameSite=lax cookies already block most cross-site form submits; this
 * adds a second layer for fetch/XHR requests that might leak through
 * misconfigurations or browser bugs.
 *
 * In dev we relax the check (Origin can be empty for some Server Action
 * style requests). In production we require a match — set ALLOWED_ORIGINS
 * if you serve under multiple hostnames (rare).
 */

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function allowedOriginsFromEnv(): string[] {
  const raw = process.env.ALLOWED_ORIGINS;
  if (raw) {
    return raw
      .split(",")
      .map((s) => s.trim().replace(/\/$/, ""))
      .filter(Boolean);
  }
  // Fall back to the public URL Vercel/Railway/Fly typically expose.
  const inferred =
    process.env.PUBLIC_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.RAILWAY_PUBLIC_DOMAIN ||
    process.env.FLY_APP_NAME;
  if (!inferred) return [];
  // RAILWAY/FLY values are bare hostnames — coerce to https URL.
  const url = inferred.startsWith("http")
    ? inferred
    : `https://${inferred.replace(/^https?:\/\//, "")}`;
  return [url.replace(/\/$/, "")];
}

export function isCsrfSafe(req: NextRequest): boolean {
  if (SAFE_METHODS.has(req.method)) return true;

  // Trust the request's own URL as a permitted origin — same-origin POSTs
  // back to ourselves should always work.
  const selfOrigin = new URL(req.url).origin;
  const allow = new Set([selfOrigin, ...allowedOriginsFromEnv()]);

  const origin = req.headers.get("origin");
  if (origin) {
    return allow.has(origin.replace(/\/$/, ""));
  }

  // Fallback to Referer when Origin is missing (very rare on POST).
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return allow.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // No Origin and no Referer on a state-changing request — refuse.
  return false;
}
