import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

// Cheap "is there a new admin reply?" probe used by the floating support
// button. We compare the user's seen marker (last_support_seen_at) against
// the most recent admin message; it's an approximation, not a per-message
// read receipt, and that's intentional — we just need a dot to draw.
export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();
    const row = await db
      .prepare(
        `SELECT COUNT(*) as c FROM messages
         WHERE user_id = ?
           AND sender = 'admin'
           AND created_at > COALESCE(
             (SELECT last_support_seen_at FROM users WHERE id = ?),
             '1970-01-01'
           )`,
      )
      .get<{ c: number }>(user.id, user.id);
    return apiOk({ unread: Number(row?.c ?? 0) });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function POST(req: NextRequest) {
  // Mark all admin messages as seen up to now.
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const user = await requireUser();
    const db = await getDb();
    await db
      .prepare(
        "UPDATE users SET last_support_seen_at = NOW() WHERE id = ?",
      )
      .run(user.id);
    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
