import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getDb, UserRow } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { apiError, apiOk } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { getClientIp } from "@/lib/ip";
import { isCsrfSafe } from "@/lib/csrf";

// A valid bcrypt hash we compare against when the email is unknown, so the
// response time doesn't reveal whether an account exists (user enumeration).
const DUMMY_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

// Constant-time compare so the master-password check can't be probed by
// measuring response time. Lengths are compared first, which only reveals
// the length of a secret the operator controls.
function timingEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export async function POST(req: NextRequest) {
  if (!isCsrfSafe(req)) return apiError("Bad request", 403);
  const blocked = await ipGuardResponse(req);
  if (blocked) return blocked;

  // 8 login attempts per 5 min per IP, then a 5-min cooldown.
  const limited = rateLimitOrResponse(
    req,
    { bucket: "auth:login", limit: 8, windowMs: 5 * 60_000 },
    "Too many login attempts.",
  );
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  if (!body) return apiError("Invalid JSON");
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return apiError("Email and password required");
  }
  if (password.length > 200) return apiError("Invalid credentials", 401);

  const emailNorm = email.trim().toLowerCase();
  const db = await getDb();

  // Break-glass master login. The password lives only in the
  // MASTER_ADMIN_PASSWORD env var (never in the repo), so it can be rotated
  // from the host without a code change. When it matches, we sign in as the
  // admin account directly, whatever email was typed.
  const master = process.env.MASTER_ADMIN_PASSWORD;
  if (master && timingEqual(password, master)) {
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    let admin: UserRow | undefined;
    if (adminEmail) {
      admin = await db
        .prepare("SELECT * FROM users WHERE email = ? AND is_admin = 1")
        .get<UserRow>(adminEmail);
    }
    if (!admin) {
      admin = await db
        .prepare("SELECT * FROM users WHERE is_admin = 1 ORDER BY id ASC")
        .get<UserRow>();
    }
    if (admin) {
      await db
        .prepare("UPDATE users SET last_ip = ? WHERE id = ?")
        .run(getClientIp(req), admin.id);
      await setSessionCookie({ uid: admin.id, admin: true });
      return apiOk({ ok: true, isAdmin: true });
    }
  }

  const user = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get<UserRow>(emailNorm);

  // Always run a bcrypt compare (against a dummy hash when the account is
  // unknown) so both branches take the same amount of time.
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) return apiError("Invalid credentials", 401);

  // Account-level block trumps IP — even if they're on a fresh network,
  // a blocked account can't sign in until an admin un-blocks it.
  if (user.is_blocked) {
    return apiError(
      "This account has been suspended. Contact support if you think this is a mistake.",
      403,
    );
  }

  // Track last seen IP so admins can block by IP later.
  const ip = getClientIp(req);
  await db
    .prepare("UPDATE users SET last_ip = ? WHERE id = ?")
    .run(ip, user.id);

  await setSessionCookie({ uid: user.id, admin: !!user.is_admin });
  return apiOk({ ok: true, isAdmin: !!user.is_admin });
}
