import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { isCsrfSafe } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const limited = rateLimitOrResponse(
      req,
      { bucket: "account:password", limit: 5, windowMs: 10 * 60_000 },
      "Too many password change attempts.",
    );
    if (limited) return limited;

    const user = await requireUser();
    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");

    const current = String(body.current ?? "");
    const next = String(body.next ?? "");

    if (!current || !next) {
      return apiError("Current and new password are required");
    }
    if (next.length < 6) {
      return apiError("New password must be at least 6 characters");
    }
    if (current === next) {
      return apiError("New password must differ from the current one");
    }

    const ok = await bcrypt.compare(current, user.password_hash);
    if (!ok) return apiError("Current password is incorrect", 401);

    const hash = await bcrypt.hash(next, 10);
    const db = await getDb();
    await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hash,
      user.id
    );

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
