import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "./db";
import { getClientIp } from "./ip";

/**
 * In-memory cache of blocked IPs with a short TTL so the hot path avoids a
 * DB round-trip on every request. Single-instance only — fine for this app's
 * deployment model.
 */
let _cache: Set<string> | null = null;
let _loadedAt = 0;
const TTL_MS = 10_000;

async function load(force = false): Promise<Set<string>> {
  const now = Date.now();
  if (!force && _cache && now - _loadedAt < TTL_MS) return _cache;
  const db = await getDb();
  const rows = await db
    .prepare("SELECT ip FROM blocked_ips")
    .all<{ ip: string }>();
  _cache = new Set(rows.map((r) => r.ip));
  _loadedAt = now;
  return _cache;
}

export async function isIpBlocked(ip: string): Promise<boolean> {
  if (!ip || ip === "unknown") return false;
  const set = await load();
  return set.has(ip);
}

/**
 * Call from API routes at the top — returns a 403 response if blocked, or
 * null to let the route proceed.
 */
export async function ipGuardResponse(
  req: NextRequest,
): Promise<NextResponse | null> {
  const ip = getClientIp(req);
  if (await isIpBlocked(ip)) {
    return NextResponse.json(
      { error: "Access denied." },
      { status: 403 },
    );
  }
  return null;
}

/** Force the cache to reload — call after admin block/unblock. */
export function invalidateBlockedIps() {
  _cache = null;
  _loadedAt = 0;
}
