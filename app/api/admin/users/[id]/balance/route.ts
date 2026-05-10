import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, UserRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const userId = Number(id);
    if (!Number.isFinite(userId)) return apiError("Invalid user id");

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const balance = Number(body.balance);
    if (!Number.isFinite(balance) || balance < 0) {
      return apiError("Invalid balance");
    }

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
