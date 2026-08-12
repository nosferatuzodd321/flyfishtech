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

  // 5 registrations per hour per IP — real humans don't sign up 10 times.
  const limited = rateLimitOrResponse(
    req,
    { bucket: "auth:register", limit: 5, windowMs: 60 * 60_000 },
    "Too many signups from this network.",
  );
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  if (!body) return apiError("Invalid JSON");
  const { name, email, password, withdrawPassword, invitationCode } =
    body as Record<string, unknown>;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof withdrawPassword !== "string" ||
    typeof invitationCode !== "string" ||
    !name.trim() ||
    !email ||
    !password ||
    !withdrawPassword ||
    !invitationCode.trim()
  ) {
    return apiError(
      "All fields are required — name, email, password, withdrawal password, and invitation code.",
    );
  }
  const nameNorm = name.trim().slice(0, 80);
  if (password.length < 6 || password.length > 200) {
    return apiError("Password must be between 6 and 200 characters");
  }
  if (withdrawPassword.length < 4 || withdrawPassword.length > 200) {
    return apiError("Withdrawal password must be between 4 and 200 characters");
  }
  if (withdrawPassword === password) {
    return apiError("Withdrawal password must differ from your login password");
  }
  const emailNorm = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
    return apiError("Invalid email address");
  }

  const codeNorm = invitationCode.trim().toUpperCase();
  const db = await getDb();

  // Validate invitation code — reusable, so we just check existence.
  const code = await db
    .prepare("SELECT code FROM invitation_codes WHERE code = ?")
    .get<{ code: string }>(codeNorm);
  if (!code) return apiError("Invalid invitation code");

  const existing = await db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(emailNorm);
  if (existing) return apiError("Email already registered");

  const [hash, withdrawHash] = await Promise.all([
    bcrypt.hash(password, 10),
    bcrypt.hash(withdrawPassword, 10),
  ]);
  const ip = getClientIp(req);

  const result = await db
    .prepare(
      `INSERT INTO users (name, email, password_hash, balance, is_admin, withdraw_password, invitation_code, last_ip)
       VALUES (?, ?, ?, 0, 0, ?, ?, ?)`,
    )
    .run(
      nameNorm,
      emailNorm,
      hash,
      withdrawHash,
      codeNorm,
      ip,
    );

  const user = (await db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get<UserRow>(result.lastInsertRowid))!;

  await setSessionCookie({ uid: user.id, admin: false });
  return apiOk({ ok: true, isAdmin: false });
}
