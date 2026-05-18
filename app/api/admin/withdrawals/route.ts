import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

type AdminWithdrawalRow = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  amount: number;
  method: "bank" | "crypto";
  bank_name: string;
  account_holder: string;
  account_number: string;
  ifsc: string;
  wallet_address: string | null;
  network: string | null;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created_at: string;
  processed_at: string | null;
};

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);

    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "50")));
    const status = searchParams.get("status") ?? "all";
    const offset = (page - 1) * limit;

    const db = await getDb();

    const whereArgs: unknown[] = [];
    let whereSql = "";
    if (status === "pending" || status === "approved" || status === "rejected") {
      whereSql = "WHERE w.status = ?";
      whereArgs.push(status);
    }

    const [countRow, pendingRow] = await Promise.all([
      db
        .prepare(`SELECT COUNT(*) AS c FROM withdrawals w ${whereSql}`)
        .get<{ c: number }>(...whereArgs),
      db
        .prepare("SELECT COUNT(*) AS c FROM withdrawals WHERE status = 'pending'")
        .get<{ c: number }>(),
    ]);

    const total = countRow?.c ?? 0;
    const pendingTotal = pendingRow?.c ?? 0;

    const rows = await db
      .prepare(
        `SELECT w.id, w.user_id, w.amount, w.method, w.bank_name, w.account_holder,
                w.account_number, w.ifsc, w.wallet_address, w.network,
                w.status, w.note, w.created_at, w.processed_at,
                u.name AS user_name, u.email AS user_email
         FROM withdrawals w
         JOIN users u ON u.id = w.user_id
         ${whereSql}
         ORDER BY
           CASE w.status WHEN 'pending' THEN 0 ELSE 1 END,
           w.created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .all<AdminWithdrawalRow>(...whereArgs, limit, offset);

    return apiOk({
      withdrawals: rows,
      total,
      pendingTotal,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
