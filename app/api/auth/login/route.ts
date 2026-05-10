import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { getDb, UserRow } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { apiError, apiOk } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { getClientIp } from "@/lib/ip";
import { isCsrfSafe } from "@/lib/csrf";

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
  const { email, password } = body as Record<string, string>;
  if (!email || !password) return apiError("Email and password required");

  const emailNorm = email.trim().toLowerCase();
  const db = await getDb();
  const user = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get<UserRow>(emailNorm);

  if (!user) return apiError("Invalid credentials", 401);
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return apiError("Invalid credentials", 401);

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
