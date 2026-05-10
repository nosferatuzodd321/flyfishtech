import type { NextRequest } from "next/server";

/**
 * Extract a best-guess client IP from common headers. Picks the first entry
 * in `x-forwarded-for`, which is what proxies (Cloudflare, Nginx, etc.) put
 * the real client IP in.
 */
export function getClientIp(req: NextRequest | Request): string {
  const h =
    "headers" in req && typeof req.headers.get === "function"
      ? req.headers
      : (req as Request).headers;

  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return (
    h.get("x-real-ip") ??
    h.get("cf-connecting-ip") ??
    "unknown"
  );
}

/**
 * Server-component friendly IP extractor — reads from next/headers.
 */
export async function getClientIpFromHeaders(): Promise<string> {
  const { headers } = await import("next/headers");
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? h.get("cf-connecting-ip") ?? "unknown";
}
