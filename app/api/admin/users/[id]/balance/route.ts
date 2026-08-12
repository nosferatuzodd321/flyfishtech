import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, UserRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

const MAX_BALANCE = 1_000_000_000; // $1B sanity ceiling

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { id } = await params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) return apiError("Invalid user id");

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const balanceRaw = Number(body.balance);
    if (!Number.isFinite(balanceRaw) || balanceRaw < 0 || balanceRaw > MAX_BALANCE) {
      return apiError("Invalid balance");
    }
    const balance = Math.round(balanceRaw * 100) / 100;

    const db = await getDb();
    const user = await db
      .prepare("SELECT * FROM users WHERE id = ? AND is_admin = 0")
      .get<UserRow>(userId);
    if (!user) return apiError("User not found", 404);

    await db.prepare("UPDATE users SET balance = ? WHERE id = ?").run(
      balance,
      userId
    );
    return apiOk({ ok: true, balance });
  } catch (e) {
    return handleAuthError(e);
  }
}
