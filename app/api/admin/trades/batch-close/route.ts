import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, TradeRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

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
    if (!Number.isFinite(multiplier) || multiplier < 0) {
      return apiError("Invalid multiplier");
    }

    const ids = Array.isArray(body.tradeIds) ? body.tradeIds : [];
    const cleanIds = ids
      .map((v: unknown) => Number(v))
      .filter((n: number) => Number.isFinite(n) && n > 0);

    if (cleanIds.length === 0) return apiError("No trades selected");
    if (cleanIds.length > 500) return apiError("Too many trades selected (max 500)");

    const db = await getDb();
    const closed: number[] = [];
    const skipped: number[] = [];

    const tx = db.transaction(async (txDb) => {
      for (const tradeId of cleanIds) {
        const trade = await txDb
          .prepare("SELECT * FROM trades WHERE id = ?")
          .get<TradeRow>(tradeId);

        if (!trade || trade.status !== "ongoing") {
          skipped.push(tradeId);
          continue;
        }

        const payout = trade.amount * multiplier;

        let exitPrice: number | null = null;
        if (trade.entry_price && Number.isFinite(trade.entry_price)) {
          const lev = trade.leverage && trade.leverage > 0 ? trade.leverage : 1;
          const priceDelta = (multiplier - 1) / lev;
          const directional =
            trade.side === "short" ? -priceDelta : priceDelta;
          exitPrice = trade.entry_price * (1 + directional);
        }

        await txDb
          .prepare(
            "UPDATE trades SET status = 'closed', multiplier = ?, payout = ?, exit_price = ?, closed_at = NOW() WHERE id = ?",
          )
          .run(multiplier, payout, exitPrice, tradeId);

        await txDb
          .prepare("UPDATE users SET balance = balance + ? WHERE id = ?")
          .run(payout, trade.user_id);

        closed.push(tradeId);
      }
    });
    await tx();

    return apiOk({ ok: true, closed, skipped });
  } catch (e) {
    return handleAuthError(e);
  }
}
