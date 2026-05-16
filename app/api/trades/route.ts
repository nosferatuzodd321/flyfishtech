import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb, TradeRow } from "@/lib/db";
import { apiError, apiOk, assertSiteOpen, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { isCsrfSafe } from "@/lib/csrf";
import { notifyAdmins } from "@/lib/push";
import { emitToAdmins } from "@/lib/notifications";

const ALLOWED_COINS = ["BTC", "ETH", "LTC", "XRP", "ADA", "SOL", "DOGE"];

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "50")));
    const status = searchParams.get("status");
    const offset = (page - 1) * limit;

    const db = await getDb();

    const whereArgs: unknown[] = [user.id];
    let whereSql = "WHERE user_id = ?";
    if (status === "ongoing" || status === "closed") {
      whereSql += " AND status = ?";
      whereArgs.push(status);
    }

    const [countRow, trades] = await Promise.all([
      db
        .prepare(`SELECT COUNT(*) AS c FROM trades ${whereSql}`)
        .get<{ c: number }>(...whereArgs),
      db
        .prepare(
          `SELECT * FROM trades ${whereSql} ORDER BY started_at DESC LIMIT ? OFFSET ?`,
        )
        .all<TradeRow>(...whereArgs, limit, offset),
    ]);

    return apiOk({
      trades,
      total: countRow?.c ?? 0,
      page,
      limit,
      pages: Math.ceil((countRow?.c ?? 0) / limit),
    });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const limited = rateLimitOrResponse(
      req,
      { bucket: "trades:create", limit: 20, windowMs: 60_000 },
      "Too many trades in a short time.",
    );
    if (limited) return limited;

    const user = await requireUser();
    await assertSiteOpen(user);
    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const {
      coin,
      amount,
      side: rawSide,
      leverage: rawLev,
      entry_price: rawEntry,
    } = body as {
      coin?: string;
      amount?: number;
      side?: string;
      leverage?: number;
      entry_price?: number;
    };
    if (!coin || !ALLOWED_COINS.includes(coin)) return apiError("Invalid coin");
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return apiError("Invalid amount");
    if (amt < 1) return apiError("Minimum trade amount is $1");

    const side =
      rawSide === "long" || rawSide === "short" ? rawSide : "long";
    const leverage =
      Number.isFinite(rawLev) && Number(rawLev) >= 1 && Number(rawLev) <= 100
        ? Math.round(Number(rawLev))
        : 1;
    const entryPrice =
      Number.isFinite(rawEntry) && Number(rawEntry) > 0 ? Number(rawEntry) : null;

    const db = await getDb();

    let trade: TradeRow | null = null;
    const tx = db.transaction(async (txDb) => {
      const row = await txDb
        .prepare("SELECT balance FROM users WHERE id = ?")
        .get<{ balance: number }>(user.id);
      if (!row) throw new Error("USER_NOT_FOUND");
      if (row.balance < amt) throw new Error("INSUFFICIENT_FUNDS");

      await txDb
        .prepare("UPDATE users SET balance = balance - ? WHERE id = ?")
        .run(amt, user.id);
      const result = await txDb
        .prepare(
          "INSERT INTO trades (user_id, coin, amount, status, side, leverage, entry_price) VALUES (?, ?, ?, 'ongoing', ?, ?, ?)"
        )
        .run(user.id, coin, amt, side, leverage, entryPrice);
      trade =
        (await txDb
          .prepare("SELECT * FROM trades WHERE id = ?")
          .get<TradeRow>(result.lastInsertRowid)) ?? null;
    });

    try {
      await tx();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "INSUFFICIENT_FUNDS") {
        return apiError("Insufficient balance. Please deposit funds before trading.", 400);
      }
      if (msg === "USER_NOT_FOUND") return apiError("User not found", 404);
      throw e;
    }

    if (trade) {
      const t = trade as TradeRow;
      const label =
        `$${t.amount.toFixed(2)} on ${t.coin} ${(t.side ?? "").toUpperCase()} ${t.leverage && t.leverage > 1 ? `${t.leverage}×` : ""}`.trim();

      // ── Real-time SSE → admin ──────────────────────────────────────────
      emitToAdmins({
        id: `trade-${t.id}`,
        type: "trade",
        title: `New trade — ${user.name}`,
        body: label,
        occurred_at: new Date().toISOString(),
      });

      // Browser push (works if admin's tab is closed) — fire and forget.
      notifyAdmins(db, {
        title: `New trade — ${user.name}`,
        body: label,
        url: "/admin",
        tag: `trade-${user.id}`,
      }).catch(() => {});
    }

    return apiOk({ trade });
  } catch (e) {
    return handleAuthError(e);
  }
}
