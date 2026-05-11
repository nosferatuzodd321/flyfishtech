import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

/**
 * List all ongoing trades across all users. Used by the admin "Trades" tab
 * for batch-closing. Joins on users so the admin can see who owns each
 * open position without separate lookups.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(500, Math.max(1, Number(searchParams.get("limit") ?? "200")));

    const db = await getDb();
    const trades = await db
      .prepare(
        `SELECT t.id, t.user_id, t.coin, t.amount, t.side, t.leverage,
                t.entry_price, t.started_at,
                u.name AS user_name, u.email AS user_email
         FROM trades t
         JOIN users u ON u.id = t.user_id
         WHERE t.status = 'ongoing'
         ORDER BY t.started_at ASC
         LIMIT ?`,
      )
      .all<{
        id: number;
        user_id: number;
        user_name: string;
        user_email: string;
        coin: string;
        amount: number;
        side: "long" | "short" | null;
        leverage: number | null;
        entry_price: number | null;
        started_at: string;
      }>(limit);

    return apiOk({ trades });
  } catch (e) {
    return handleAuthError(e);
  }
}
