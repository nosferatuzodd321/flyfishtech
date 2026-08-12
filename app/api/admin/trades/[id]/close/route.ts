import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, TradeRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

// Sanity ceiling so a fat-fingered multiplier can't credit an absurd payout.
const MAX_MULTIPLIER = 1000;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { id } = await params;
    const tradeId = Number(id);
    if (!Number.isInteger(tradeId) || tradeId <= 0) return apiError("Invalid trade id");

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const multiplier = Number(body.multiplier);
    if (!Number.isFinite(multiplier) || multiplier < 0 || multiplier > MAX_MULTIPLIER) {
      return apiError(`Invalid multiplier (0–${MAX_MULTIPLIER})`);
    }

    const db = await getDb();
    const trade = await db
      .prepare("SELECT * FROM trades WHERE id = ?")
      .get<TradeRow>(tradeId);
    if (!trade) return apiError("Trade not found", 404);
    if (trade.status !== "ongoing") return apiError("Trade is not ongoing");

    const payout = Math.round(trade.amount * multiplier * 100) / 100;

    // Derive an exit price the trade detail can show: entry_price * multiplier
    // for a long, divided for a short. If we don't have an entry_price, leave
    // exit_price NULL — the UI handles that.
    let exitPrice: number | null = null;
    if (trade.entry_price && Number.isFinite(trade.entry_price)) {
      const lev = trade.leverage && trade.leverage > 0 ? trade.leverage : 1;
      // multiplier - 1 is the relative P/L on the principal. Reverse-engineer
      // the asset-price move that would produce it: priceDelta% = pnl% / leverage.
      const priceDelta = (multiplier - 1) / lev;
      const directional = trade.side === "short" ? -priceDelta : priceDelta;
      exitPrice = trade.entry_price * (1 + directional);
    }

    const tx = db.transaction(async (txDb) => {
      // Guard on status so two concurrent closes can't credit the payout twice.
      const closed = await txDb
        .prepare(
          "UPDATE trades SET status = 'closed', multiplier = ?, payout = ?, exit_price = ?, closed_at = NOW() WHERE id = ? AND status = 'ongoing'"
        )
        .run(multiplier, payout, exitPrice, tradeId);
      if (closed.changes === 0) throw new Error("ALREADY_CLOSED");
      await txDb
        .prepare("UPDATE users SET balance = balance + ? WHERE id = ?")
        .run(payout, trade.user_id);
    });
    try {
      await tx();
    } catch (e) {
      if (e instanceof Error && e.message === "ALREADY_CLOSED") {
        return apiError("Trade is not ongoing");
      }
      throw e;
    }

    return apiOk({ ok: true, payout });
  } catch (e) {
    return handleAuthError(e);
  }
}
