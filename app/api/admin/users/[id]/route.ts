import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, TradeRow, UserRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const userId = Number(id);
    if (!Number.isFinite(userId)) return apiError("Invalid user id");

    const db = await getDb();
    const user = await db
      .prepare(
        "SELECT id, name, email, balance, created_at, last_ip, invitation_code, is_blocked, blocked_at FROM users WHERE id = ? AND is_admin = 0"
      )
      .get<
        Pick<
          UserRow,
          | "id"
          | "name"
          | "email"
          | "balance"
          | "created_at"
          | "last_ip"
          | "invitation_code"
          | "is_blocked"
          | "blocked_at"
        >
      >(userId);
    if (!user) return apiError("User not found", 404);

    const trades = await db
      .prepare(
        "SELECT * FROM trades WHERE user_id = ? ORDER BY started_at DESC"
      )
      .all<TradeRow>(userId);

    const ipBlocked = user.last_ip
      ? !!(await db
          .prepare("SELECT ip FROM blocked_ips WHERE ip = ?")
          .get(user.last_ip))
      : false;
    const accountBlocked = !!user.is_blocked;

    return apiOk({
      user,
      trades,
      // `blocked` (legacy) is the OR so older callers keep working.
      blocked: ipBlocked || accountBlocked,
      ipBlocked,
      accountBlocked,
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
