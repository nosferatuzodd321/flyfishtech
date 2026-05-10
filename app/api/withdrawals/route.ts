import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { requireUser } from "@/lib/auth";
import { getDb, WithdrawalRow } from "@/lib/db";
import { apiError, apiOk, assertSiteOpen, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { isCsrfSafe } from "@/lib/csrf";

export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();
    const rows = await db
      .prepare(
        "SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC",
      )
      .all<WithdrawalRow>(user.id);
    return apiOk({ withdrawals: rows });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const blocked = await ipGuardResponse(req);
    if (blocked) return blocked;

    const limited = rateLimitOrResponse(
      req,
      { bucket: "withdrawals:create", limit: 5, windowMs: 10 * 60_000 },
      "Too many withdrawal attempts.",
    );
    if (limited) return limited;

    const user = await requireUser();
    await assertSiteOpen(user);
    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");

    const {
      amount,
      bankName,
      accountHolder,
      accountNumber,
      ifsc,
      withdrawPassword,
    } = body as Record<string, string | number>;

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return apiError("Invalid amount");
    if (amt < 100) return apiError("Minimum withdrawal is ₹100");

    if (
      !bankName ||
      !accountHolder ||
      !accountNumber ||
      !ifsc ||
      !withdrawPassword
    ) {
      return apiError("All withdrawal fields are required");
    }

    const ifscNorm = String(ifsc).trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscNorm)) {
      return apiError("Invalid IFSC code (e.g. HDFC0001234)");
    }
    const accNorm = String(accountNumber).trim();
    if (!/^\d{6,20}$/.test(accNorm)) {
      return apiError("Invalid account number");
    }

    if (!user.withdraw_password) {
      return apiError(
        "No withdrawal password set on this account. Contact support.",
      );
    }
    const withdrawOk = await bcrypt.compare(
      String(withdrawPassword),
      user.withdraw_password,
    );
    if (!withdrawOk) {
      return apiError("Incorrect withdrawal password", 401);
    }

    const db = await getDb();
    let withdrawal: WithdrawalRow | null = null;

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
          `INSERT INTO withdrawals
             (user_id, amount, bank_name, account_holder, account_number, ifsc, status)
           VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        )
        .run(
          user.id,
          amt,
          String(bankName),
          String(accountHolder),
          accNorm,
          ifscNorm,
        );
      withdrawal =
        (await txDb
          .prepare("SELECT * FROM withdrawals WHERE id = ?")
          .get<WithdrawalRow>(result.lastInsertRowid)) ?? null;
    });

    try {
      await tx();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "INSUFFICIENT_FUNDS") {
        return apiError(
          "Insufficient balance for this withdrawal.",
          400,
        );
      }
      if (msg === "USER_NOT_FOUND") return apiError("User not found", 404);
      throw e;
    }

    return apiOk({ withdrawal });
  } catch (e) {
    return handleAuthError(e);
  }
}
