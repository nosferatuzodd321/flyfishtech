import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, MessageRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

type Params = { params: Promise<{ userId: string; messageId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { userId, messageId } = await params;
    const uid = Number(userId);
    const mid = Number(messageId);
    if (!Number.isFinite(uid) || !Number.isFinite(mid))
      return apiError("Invalid id");

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const text = String(body.body ?? "").trim();
    if (!text) return apiError("Message cannot be empty");
    if (text.length > 2000) return apiError("Message is too long");

    const db = await getDb();
    const message = await db
      .prepare("SELECT * FROM messages WHERE id = ? AND user_id = ?")
      .get<MessageRow>(mid, uid);
    if (!message) return apiError("Message not found", 404);
    if (message.sender !== "admin")
      return apiError("Can only edit admin messages");

    await db
      .prepare("UPDATE messages SET body = ?, edited_at = NOW() WHERE id = ?")
      .run(text, mid);

    const updated = await db
      .prepare("SELECT * FROM messages WHERE id = ?")
      .get<MessageRow>(mid);

    return apiOk({ message: updated });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { userId, messageId } = await params;
    const uid = Number(userId);
    const mid = Number(messageId);
    if (!Number.isFinite(uid) || !Number.isFinite(mid))
      return apiError("Invalid id");

    const db = await getDb();
    const message = await db
      .prepare("SELECT id FROM messages WHERE id = ? AND user_id = ?")
      .get(mid, uid);
    if (!message) return apiError("Message not found", 404);

    await db.prepare("DELETE FROM messages WHERE id = ?").run(mid);

    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
