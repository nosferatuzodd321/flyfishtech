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

function getPublicOrigin(req: NextRequest): string {
  // Behind Railway's (or any) reverse proxy, req.url is the internal URL
  // (e.g. http://localhost:8080). Use forwarded headers to recover the
  // real public origin the browser sees.
  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = (forwardedHost || req.headers.get("host") || "").split(",")[0].trim();
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ||
      (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

export function isCsrfSafe(req: NextRequest): boolean {
  if (SAFE_METHODS.has(req.method)) return true;

  // Trust the request's own public-facing origin — same-origin POSTs
  // back to ourselves should always work.
  const selfOrigin = getPublicOrigin(req);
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
