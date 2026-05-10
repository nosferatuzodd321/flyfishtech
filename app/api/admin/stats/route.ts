import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

type CountRow = { c: number };
type SumRow = { s: number | null };

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();

    const userCount =
      (await db
        .prepare("SELECT COUNT(*) AS c FROM users WHERE is_admin = 0")
        .get<CountRow>())!.c;

    const totalBalance =
      (await db
        .prepare("SELECT SUM(balance) AS s FROM users WHERE is_admin = 0")
        .get<SumRow>())!.s ?? 0;

    const activeCount =
      (await db
        .prepare("SELECT COUNT(*) AS c FROM trades WHERE status = 'ongoing'")
        .get<CountRow>())!.c;

    const activeVolume =
      (await db
        .prepare("SELECT SUM(amount) AS s FROM trades WHERE status = 'ongoing'")
        .get<SumRow>())!.s ?? 0;

    const closedCount =
      (await db
        .prepare("SELECT COUNT(*) AS c FROM trades WHERE status = 'closed'")
        .get<CountRow>())!.c;

    const payoutsPaid =
      (await db
        .prepare("SELECT SUM(payout) AS s FROM trades WHERE status = 'closed'")
        .get<SumRow>())!.s ?? 0;

    // Count threads where the last message was sent by the user (needs admin reply).
    // Uses MAX(id) as a proxy for most-recent — safe because id is auto-increment.
    const unreadThreads =
      (await db
        .prepare(
          `SELECT COUNT(*) AS c
           FROM (
             SELECT user_id, sender
             FROM messages
             WHERE id IN (SELECT MAX(id) FROM messages GROUP BY user_id)
           ) last_msgs
           WHERE sender = 'user'`,
        )
        .get<CountRow>())!.c;

    return apiOk({
      userCount,
      totalBalance,
      activeCount,
      activeVolume,
      closedCount,
      payoutsPaid,
      unreadThreads,
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
