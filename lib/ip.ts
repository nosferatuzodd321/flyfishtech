import type { NextRequest } from "next/server";

/**
 * Client IP extraction that resists `X-Forwarded-For` spoofing.
 *
 * The leftmost XFF entry is whatever the *client* sent — a proxy appends the
 * real socket IP to the end — so trusting `xff.split(",")[0]` lets anyone mint
 * a fresh rate-limit bucket or dodge an IP ban by sending a random header.
 *
 * Order of trust:
 *   1. `CLIENT_IP_HEADER` env override (operator knows their proxy).
 *   2. Platform edge headers the client cannot forge (the edge overwrites
 *      them): Cloudflare, Fly.io, Akamai true-client-ip, Nginx x-real-ip.
 *   3. The *rightmost* XFF entry — the hop added by our own trusted proxy.
 */

const TRUSTED_IP_HEADERS = [
  "cf-connecting-ip",
  "fly-client-ip",
  "true-client-ip",
  "x-real-ip",
];

type Getter = (name: string) => string | null | undefined;

function pickClientIp(get: Getter): string {
  const custom = process.env.CLIENT_IP_HEADER;
  if (custom) {
    const v = get(custom.toLowerCase());
    if (v) return v.split(",")[0]!.trim();
  }

  for (const name of TRUSTED_IP_HEADERS) {
    const v = get(name);
    if (v) return v.split(",")[0]!.trim();
  }

  const fwd = get("x-forwarded-for");
  if (fwd) {
    const parts = fwd
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) return parts[parts.length - 1]!;
  }

  return "unknown";
}

/** Extract a best-guess, spoof-resistant client IP from request headers. */
export function getClientIp(req: NextRequest | Request): string {
  const h =
    "headers" in req && typeof req.headers.get === "function"
      ? req.headers
      : (req as Request).headers;
  return pickClientIp((name) => h.get(name));
}

/** Server-component friendly IP extractor — reads from next/headers. */
export async function getClientIpFromHeaders(): Promise<string> {
  const { headers } = await import("next/headers");
  const h = await headers();
  return pickClientIp((name) => h.get(name));
}
