import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, TradeRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";
import { notifyUser as pushUser } from "@/lib/push";
import { emitToUser } from "@/lib/notifications";

// Sanity ceiling so a fat-fingered multiplier can't credit an absurd payout.
const MAX_MULTIPLIER = 1000;

/**
 * Close multiple ongoing trades in one shot. All selected trades are closed
 * at the same `multiplier`. Skips trades that are already closed (the user
 * UI may have raced us) and reports them in `skipped`.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");

    const multiplier = Number(body.multiplier);
    if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > MAX_MULTIPLIER) {
      return apiError(`Invalid multiplier (0–${MAX_MULTIPLIER})`);
    }

    const ids = Array.isArray(body.tradeIds) ? body.tradeIds : [];
    // Dedupe so a repeated id can't be paid out twice within one request.
    const cleanIds = [
      ...new Set(
        ids
          .map((v: unknown) => Number(v))
          .filter((n: number) => Number.isInteger(n) && n > 0),
      ),
    ] as number[];

    if (cleanIds.length === 0) return apiError("No trades selected");
    if (cleanIds.length > 500) return apiError("Too many trades selected (max 500)");

    const db = await getDb();
    const closed: number[] = [];
    const skipped: number[] = [];
    // Track per-user payouts so we can notify each user once.
    const userPayouts = new Map<number, { coin: string; payout: number; amount: number }[]>();

    const tx = db.transaction(async (txDb) => {
      for (const tradeId of cleanIds) {
        const trade = await txDb
          .prepare("SELECT * FROM trades WHERE id = ?")
          .get<TradeRow>(tradeId);

        if (!trade || trade.status !== "ongoing") {
          skipped.push(tradeId);
          continue;
        }

        const payout = Math.round(trade.amount * multiplier * 100) / 100;

        let exitPrice: number | null = null;
        if (trade.entry_price && Number.isFinite(trade.entry_price)) {
          const lev = trade.leverage && trade.leverage > 0 ? trade.leverage : 1;
          const priceDelta = (multiplier - 1) / lev;
          const directional =
            trade.side === "short" ? -priceDelta : priceDelta;
          exitPrice = trade.entry_price * (1 + directional);
        }

        // Guard on status so a concurrent single/batch close can't double-pay.
        const upd = await txDb
          .prepare(
            "UPDATE trades SET status = 'closed', multiplier = ?, payout = ?, exit_price = ?, closed_at = NOW() WHERE id = ? AND status = 'ongoing'",
          )
          .run(multiplier, payout, exitPrice, tradeId);
        if (upd.changes === 0) {
          skipped.push(tradeId);
          continue;
        }

        await txDb
          .prepare("UPDATE users SET balance = balance + ? WHERE id = ?")
          .run(payout, trade.user_id);

        closed.push(tradeId);

        // Collect per user
        if (!userPayouts.has(trade.user_id)) userPayouts.set(trade.user_id, []);
        userPayouts.get(trade.user_id)!.push({
          coin: trade.coin,
          payout,
          amount: trade.amount,
        });
      }
    });
    await tx();

    // ── Notify each affected user ──────────────────────────────────────────
    const now = new Date().toISOString();
    for (const [userId, trades] of userPayouts) {
      const totalPayout = trades.reduce((s, t) => s + t.payout, 0);
      const totalInvested = trades.reduce((s, t) => s + t.amount, 0);
      const profit = totalPayout - totalInvested;
      const coins = [...new Set(trades.map((t) => t.coin))].join(", ");
      const label =
        trades.length === 1
          ? `Your ${coins} trade was closed. ${profit >= 0 ? "+" : ""}$${profit.toFixed(2)}`
          : `${trades.length} trades closed (${coins}). ${profit >= 0 ? "+" : ""}$${profit.toFixed(2)}`;

      emitToUser(userId, {
        id: `tc-${Date.now()}-${userId}`,
        type: "trade_closed",
        title: "Trade closed",
        body: label,
        occurred_at: now,
      });

      pushUser(db, userId, {
        title: "Trade closed",
        body: label,
        url: "/home",
        tag: "trade-closed",
      }).catch(() => {});
    }

    return apiOk({ ok: true, closed, skipped });
  } catch (e) {
    return handleAuthError(e);
  }
}
