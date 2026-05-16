import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

export type AdminNotif = {
  id: string;           // unique key for dedup
  kind: "trade" | "message" | "withdrawal";
  user_name: string;
  body: string;
  occurred_at: string;  // ISO string
};

/**
 * Returns the 30 most-recent admin-relevant events:
 *  - trades placed by users (last 48 h)
 *  - support messages from users (last 48 h)
 *  - pending withdrawal requests (last 7 days)
 * Sorted newest-first. Used by the admin notification bell.
 */
export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();

    const [trades, messages, withdrawals] = await Promise.all([
      db
        .prepare(
          `SELECT t.id, t.coin, t.amount, t.side, t.leverage, t.started_at,
                  u.name AS user_name
           FROM trades t
           JOIN users u ON u.id = t.user_id
           WHERE t.started_at > NOW() - INTERVAL '48 hours'
           ORDER BY t.started_at DESC
           LIMIT 20`,
        )
        .all<{
          id: number;
          coin: string;
          amount: number;
          side: string | null;
          leverage: number | null;
          started_at: string;
          user_name: string;
        }>(),

      db
        .prepare(
          `SELECT m.id, m.body, m.created_at, u.name AS user_name
           FROM messages m
           JOIN users u ON u.id = m.user_id
           WHERE m.sender = 'user'
             AND m.created_at > NOW() - INTERVAL '48 hours'
           ORDER BY m.created_at DESC
           LIMIT 20`,
        )
        .all<{
          id: number;
          body: string;
          created_at: string;
          user_name: string;
        }>(),

      db
        .prepare(
          `SELECT w.id, w.amount, w.created_at, u.name AS user_name
           FROM withdrawals w
           JOIN users u ON u.id = w.user_id
           WHERE w.status = 'pending'
             AND w.created_at > NOW() - INTERVAL '7 days'
           ORDER BY w.created_at DESC
           LIMIT 10`,
        )
        .all<{
          id: number;
          amount: number;
          created_at: string;
          user_name: string;
        }>(),
    ]);

    const notifs: AdminNotif[] = [
      ...trades.map((t) => ({
        id: `trade-${t.id}`,
        kind: "trade" as const,
        user_name: t.user_name,
        body: `$${t.amount.toFixed(2)} on ${t.coin}${t.side ? ` (${t.side}${t.leverage && t.leverage > 1 ? ` ${t.leverage}×` : ""})` : ""}`,
        occurred_at: t.started_at,
      })),
      ...messages.map((m) => ({
        id: `msg-${m.id}`,
        kind: "message" as const,
        user_name: m.user_name,
        body: m.body.length > 80 ? m.body.slice(0, 80) + "…" : m.body,
        occurred_at: m.created_at,
      })),
      ...withdrawals.map((w) => ({
        id: `wd-${w.id}`,
        kind: "withdrawal" as const,
        user_name: w.user_name,
        body: `Withdrawal request for $${w.amount.toFixed(2)} — awaiting review`,
        occurred_at: w.created_at,
      })),
    ].sort(
      (a, b) =>
        new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime(),
    ).slice(0, 30);

    return apiOk({ notifs });
  } catch (e) {
    return handleAuthError(e);
  }
}
