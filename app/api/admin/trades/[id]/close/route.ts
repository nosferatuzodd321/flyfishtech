import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, TradeRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const tradeId = Number(id);
    if (!Number.isFinite(tradeId)) return apiError("Invalid trade id");

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const multiplier = Number(body.multiplier);
    if (!Number.isFinite(multiplier) || multiplier < 0) {
      return apiError("Invalid multiplier");
    }

    const db = await getDb();
    const trade = await db
      .prepare("SELECT * FROM trades WHERE id = ?")
      .get<TradeRow>(tradeId);
    if (!trade) return apiError("Trade not found", 404);
    if (trade.status !== "ongoing") return apiError("Trade is not ongoing");

    const payout = trade.amount * multiplier;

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
      await txDb
        .prepare(
          "UPDATE trades SET status = 'closed', multiplier = ?, payout = ?, exit_price = ?, closed_at = NOW() WHERE id = ?"
        )
        .run(multiplier, payout, exitPrice, tradeId);
      await txDb
        .prepare("UPDATE users SET balance = balance + ? WHERE id = ?")
        .run(payout, trade.user_id);
    });
    await tx();

    return apiOk({ ok: true, payout });
  } catch (e) {
    return handleAuthError(e);
  }
}
