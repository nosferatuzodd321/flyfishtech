import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, WithdrawalRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { notifyUser as pushUser } from "@/lib/push";
import { emitToUser } from "@/lib/notifications";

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
      await db
        .prepare(
          `UPDATE withdrawals
             SET status = 'approved', note = ?, processed_at = NOW()
             WHERE id = ?`,
        )
        .run(note, wid);

      // ── Real-time SSE → user ─────────────────────────────────────────
      emitToUser(row.user_id, {
        id: `wd-approved-${wid}`,
        type: "withdrawal_approved",
        title: "Withdrawal approved",
        body: `Your withdrawal of $${row.amount.toFixed(2)} has been approved.`,
        occurred_at: new Date().toISOString(),
      });

      // Browser push (works if user's tab is closed).
      pushUser(db, row.user_id, {
        title: "Withdrawal approved ✓",
        body: `Your withdrawal of $${row.amount.toFixed(2)} has been approved.`,
        url: "/home",
        tag: "withdrawal",
      }).catch(() => {});
    } else {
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

      const reason = note?.trim()
        ? `Rejected: ${note.trim().slice(0, 80)}`
        : "Your withdrawal was rejected. Balance refunded.";

      // ── Real-time SSE → user ─────────────────────────────────────────
      emitToUser(row.user_id, {
        id: `wd-rejected-${wid}`,
        type: "withdrawal_rejected",
        title: "Withdrawal rejected",
        body: reason,
        occurred_at: new Date().toISOString(),
      });

      // Browser push.
      pushUser(db, row.user_id, {
        title: "Withdrawal rejected",
        body: reason,
        url: "/home",
        tag: "withdrawal",
      }).catch(() => {});
    }

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
