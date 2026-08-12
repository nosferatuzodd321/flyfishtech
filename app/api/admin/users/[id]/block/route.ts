import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, UserRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";
import { invalidateBlockedIps } from "@/lib/blocked-ips";

// Action vocabulary:
//   block        — block the account AND (best-effort) the user's last IP.
//                  After this they can't log in from any IP, and their last
//                  known IP can't even reach the marketing site.
//   unblock      — clear the account block AND any IP rows tied to this user.
//   block_ip     — IP-only block (legacy "block by IP" affordance).
//   unblock_ip   — clear IP rows only, leave account flag alone.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { id } = await params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) return apiError("Invalid user id");

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "block");

    const db = await getDb();
    const user = await db
      .prepare("SELECT * FROM users WHERE id = ? AND is_admin = 0")
      .get<UserRow>(userId);
    if (!user) return apiError("User not found", 404);

    if (action === "block") {
      // Always set the account flag — that part doesn't depend on having
      // an IP recorded.
      await db
        .prepare(
          "UPDATE users SET is_blocked = 1, blocked_at = NOW() WHERE id = ?",
        )
        .run(userId);

      // Best-effort: also block the last IP so anonymous traffic from that
      // address is denied. If we don't have one yet (user hasn't logged in
      // since the column was added), the account block alone still keeps
      // them out — we just report it back.
      let blockedIp: string | null = null;
      if (user.last_ip && user.last_ip !== "unknown") {
        await db
          .prepare(
            `INSERT INTO blocked_ips (ip, user_id, blocked_at) VALUES (?, ?, NOW())
             ON CONFLICT(ip) DO UPDATE SET user_id = EXCLUDED.user_id, blocked_at = NOW()`,
          )
          .run(user.last_ip, userId);
        blockedIp = user.last_ip;
        invalidateBlockedIps();
      }
      return apiOk({ ok: true, blockedIp, accountBlocked: true });
    }

    if (action === "unblock") {
      await db
        .prepare(
          "UPDATE users SET is_blocked = 0, blocked_at = NULL WHERE id = ?",
        )
        .run(userId);
      await db
        .prepare("DELETE FROM blocked_ips WHERE user_id = ?")
        .run(userId);
      invalidateBlockedIps();
      return apiOk({ ok: true });
    }

    if (action === "block_ip") {
      const ip = user.last_ip;
      if (!ip || ip === "unknown") {
        return apiError(
          "Cannot block by IP — no IP recorded for this user yet (they need to log in at least once).",
        );
      }
      await db
        .prepare(
          `INSERT INTO blocked_ips (ip, user_id, blocked_at) VALUES (?, ?, NOW())
           ON CONFLICT(ip) DO UPDATE SET user_id = EXCLUDED.user_id, blocked_at = NOW()`,
        )
        .run(ip, userId);
      invalidateBlockedIps();
      return apiOk({ ok: true, blockedIp: ip });
    }

    if (action === "unblock_ip") {
      await db
        .prepare("DELETE FROM blocked_ips WHERE user_id = ?")
        .run(userId);
      invalidateBlockedIps();
      return apiOk({ ok: true });
    }

    return apiError("Invalid action");
  } catch (e) {
    return handleAuthError(e);
  }
}
