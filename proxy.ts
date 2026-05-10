import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware. Today its only job is CSRF: every state-changing API
 * request (POST/PUT/PATCH/DELETE) must come from a browser context whose
 * Origin / Referer matches our own origin (or one of ALLOWED_ORIGINS).
 *
 * SameSite=lax cookies already block most cross-site form posts, but this
 * adds a header check that catches fetch/XHR cases SameSite doesn't cover.
 *
 * Runs at the edge — no DB, no Node-only modules. Just headers.
 */

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function allowedOrigins(): string[] {
  const list: string[] = [];
  const raw = process.env.ALLOWED_ORIGINS;
  if (raw) {
    for (const s of raw.split(",")) {
      const v = s.trim().replace(/\/$/, "");
      if (v) list.push(v);
    }
  }
  // Common platform-provided hostnames — we accept these as fallbacks so
  // a fresh deploy without ALLOWED_ORIGINS still works.
  const inferred =
    process.env.PUBLIC_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.RAILWAY_PUBLIC_DOMAIN ||
    process.env.FLY_APP_NAME;
  if (inferred) {
    const url = inferred.startsWith("http")
      ? inferred
      : `https://${inferred.replace(/^https?:\/\//, "")}`;
    list.push(url.replace(/\/$/, ""));
  }
  return list;
}

export function proxy(req: NextRequest) {
  if (SAFE_METHODS.has(req.method)) return NextResponse.next();
  if (!req.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();

  const selfOrigin = new URL(req.url).origin;
  const allow = new Set([selfOrigin, ...allowedOrigins()]);

  const origin = req.headers.get("origin");
  if (origin) {
    if (!allow.has(origin.replace(/\/$/, ""))) {
      return NextResponse.json({ error: "Bad request" }, { status: 403 });
    }
    return NextResponse.next();
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      if (!allow.has(new URL(referer).origin)) {
        return NextResponse.json({ error: "Bad request" }, { status: 403 });
      }
      return NextResponse.next();
    } catch {
      return NextResponse.json({ error: "Bad request" }, { status: 403 });
    }
  }

  // Neither header present on a state-changing request: refuse.
  return NextResponse.json({ error: "Bad request" }, { status: 403 });
}

export const config = {
  matcher: ["/api/:path*"],
};
