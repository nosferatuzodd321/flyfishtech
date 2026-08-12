import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { requireUser } from "@/lib/auth";
import { getDb, WithdrawalRow } from "@/lib/db";
import { apiError, apiOk, assertSiteOpen, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { isCsrfSafe } from "@/lib/csrf";
import { PK_WALLET_LABEL, normalizePkMobile } from "@/lib/pakistani-banks";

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

    const method = body.method === "crypto" ? "crypto" : "bank";
    const amtRaw = Number(body.amount);
    if (!Number.isFinite(amtRaw) || amtRaw <= 0) return apiError("Invalid amount");
    // Round to cents so float dust can't create un-withdrawable balances.
    const amt = Math.round(amtRaw * 100) / 100;
    if (amt <= 0) return apiError("Invalid amount");

    const withdrawPassword = body.withdrawPassword;
    if (!withdrawPassword) {
      return apiError("Withdrawal password is required");
    }

    // Validate method-specific fields
    let bankName = "";
    let accountHolder = "";
    let accountNumber = "";
    let ifsc = "";
    let walletAddress: string | null = null;
    let network: string | null = null;

    if (method === "bank") {
      const country = body.country === "pakistan" ? "pakistan" : "india";
      // Pakistan additionally supports mobile wallets (EasyPaisa / JazzCash).
      const channel =
        country === "pakistan" &&
        (body.channel === "easypaisa" || body.channel === "jazzcash")
          ? (body.channel as "easypaisa" | "jazzcash")
          : "bank";

      const ah = String(body.accountHolder ?? "").trim();
      if (!ah) return apiError("Account holder name is required");
      accountHolder = ah.slice(0, 120);

      if (country === "pakistan" && channel !== "bank") {
        // ── EasyPaisa / JazzCash mobile wallet ──
        const phoneNorm = normalizePkMobile(body.phone);
        if (!phoneNorm) {
          return apiError("Invalid mobile number (e.g. 03XXXXXXXXX)");
        }
        bankName = PK_WALLET_LABEL[channel];
        accountNumber = phoneNorm;
        ifsc = "MOBILE-PK";
      } else if (country === "pakistan") {
        // ── Pakistan bank (IBAN) ──
        const bn = String(body.bankName ?? "").trim();
        if (!bn) return apiError("Bank name is required");
        bankName = bn.slice(0, 120);
        const ib = body.iban;
        if (!ib) return apiError("IBAN is required");
        const ibanNorm = String(ib).trim().toUpperCase();
        if (!/^PK\d{2}[A-Z]{4}\d{16}$/.test(ibanNorm)) {
          return apiError("Invalid IBAN (e.g. PK36SCBL0000001123456702)");
        }
        accountNumber = ibanNorm;
        ifsc = "IBAN-PK";
      } else {
        // ── India bank ──
        const bn = String(body.bankName ?? "").trim();
        if (!bn) return apiError("Bank name is required");
        bankName = bn.slice(0, 120);
        const { accountNumber: an, ifsc: ic } = body;
        if (!an || !ic) return apiError("All bank fields are required");
        const ifscNorm = String(ic).trim().toUpperCase();
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscNorm)) {
          return apiError("Invalid IFSC code (e.g. HDFC0001234)");
        }
        const accNorm = String(an).trim();
        if (!/^\d{6,20}$/.test(accNorm)) {
          return apiError("Invalid account number");
        }
        accountNumber = accNorm;
        ifsc = ifscNorm;
      }
    } else {
      // Crypto withdrawal
      const { walletAddress: wa, network: nw } = body;
      if (!wa || !nw) {
        return apiError("Wallet address and network are required");
      }
      const walletNorm = String(wa).trim();
      if (walletNorm.length < 10 || walletNorm.length > 120) {
        return apiError("Invalid wallet address");
      }
      const VALID_NETWORKS = ["TRC20", "ERC20", "BEP20", "SOL", "POLYGON", "ARBITRUM", "TON"];
      const networkNorm = String(nw).trim().toUpperCase();
      if (!VALID_NETWORKS.includes(networkNorm)) {
        return apiError("Invalid network. Supported: " + VALID_NETWORKS.join(", "));
      }
      walletAddress = walletNorm;
      network = networkNorm;
      bankName = "USDT";
      accountHolder = networkNorm;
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
      // Atomic, self-guarding debit: the row is only updated when the balance
      // still covers the amount, so two concurrent withdrawals can't overdraw.
      const debit = await txDb
        .prepare(
          "UPDATE users SET balance = balance - ? WHERE id = ? AND balance >= ?",
        )
        .run(amt, user.id, amt);
      if (debit.changes === 0) {
        const exists = await txDb
          .prepare("SELECT 1 AS x FROM users WHERE id = ?")
          .get<{ x: number }>(user.id);
        throw new Error(exists ? "INSUFFICIENT_FUNDS" : "USER_NOT_FOUND");
      }

      const result = await txDb
        .prepare(
          `INSERT INTO withdrawals
             (user_id, amount, method, bank_name, account_holder, account_number, ifsc, wallet_address, network, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        )
        .run(
          user.id,
          amt,
          method,
          bankName,
          accountHolder,
          accountNumber,
          ifsc,
          walletAddress,
          network,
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
