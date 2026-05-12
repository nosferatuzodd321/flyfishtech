import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

/** Save or update a push subscription for the current user. */
export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const user = await requireUser();

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");

    const { endpoint, keys } = body as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };

    if (
      typeof endpoint !== "string" ||
      typeof keys?.p256dh !== "string" ||
      typeof keys?.auth !== "string"
    ) {
      return apiError("Invalid subscription object");
    }

    const db = await getDb();

    // Upsert: if this user already has a sub for this endpoint, update keys.
    await db
      .prepare(
        `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id, endpoint)
         DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
      )
      .run(user.id, endpoint, keys.p256dh, keys.auth);

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}

/** Remove a push subscription (user is unsubscribing). */
export async function DELETE(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    const user = await requireUser();

    const body = await req.json().catch(() => null);
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : null;
    if (!endpoint) return apiError("Missing endpoint");

    const db = await getDb();
    await db
      .prepare(
        "DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?",
      )
      .run(user.id, endpoint);

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
