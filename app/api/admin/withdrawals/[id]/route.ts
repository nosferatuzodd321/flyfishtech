import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, WithdrawalRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const wid = Number(id);
    if (!Number.isFinite(wid)) return apiError("Invalid withdrawal id");

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const note = typeof body?.note === "string" ? body.note.slice(0, 500) : null;

    if (action !== "approve" && action !== "reject") {
      return apiError("Invalid action");
    }

    const db = await getDb();
    const row = await db
      .prepare("SELECT * FROM withdrawals WHERE id = ?")
      .get<WithdrawalRow>(wid);
    if (!row) return apiError("Withdrawal not found", 404);
    if (row.status !== "pending") {
      return apiError("This withdrawal has already been processed");
    }

    if (action === "approve") {
      // Funds were already deducted at request time. Just mark it approved.
      await db
        .prepare(
          `UPDATE withdrawals
             SET status = 'approved', note = ?, processed_at = NOW()
             WHERE id = ?`,
        )
        .run(note, wid);
    } else {
      // Reject — refund the user's balance.
      const tx = db.transaction(async (txDb) => {
        await txDb
          .prepare(
            `UPDATE withdrawals
               SET status = 'rejected', note = ?, processed_at = NOW()
               WHERE id = ?`,
          )
          .run(note, wid);
        await txDb
          .prepare("UPDATE users SET balance = balance + ? WHERE id = ?")
          .run(row.amount, row.user_id);
      });
      await tx();
    }

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
