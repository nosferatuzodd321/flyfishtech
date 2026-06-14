import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, MessageRow, UserRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { saveImage } from "@/lib/storage";
import { isCsrfSafe } from "@/lib/csrf";
import { notifyUser as pushUser } from "@/lib/push";
import { emitToUser } from "@/lib/notifications";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    await requireAdmin();
    const { userId } = await params;
    const uid = Number(userId);
    if (!Number.isFinite(uid)) return apiError("Invalid user id");

    const db = await getDb();
    const user = await db
      .prepare("SELECT id, name, email, last_support_seen_at FROM users WHERE id = ? AND is_admin = 0")
      .get<Pick<UserRow, "id" | "name" | "email" | "last_support_seen_at">>(uid);
    if (!user) return apiError("User not found", 404);

    const messages = await db
      .prepare(
        "SELECT * FROM messages WHERE user_id = ? ORDER BY created_at ASC"
      )
      .all<MessageRow>(uid);

    return apiOk({ user, messages });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { userId } = await params;
    const uid = Number(userId);
    if (!Number.isFinite(uid)) return apiError("Invalid user id");

    const contentType = req.headers.get("content-type") ?? "";
    let text = "";
    let attachmentPath: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      text = String(form.get("body") ?? "").trim();
      const file = form.get("attachment");
      if (file && typeof file !== "string") {
        const f = file as File;
        const buf = Buffer.from(await f.arrayBuffer());
        try {
          const saved = await saveImage(buf, f.type);
          attachmentPath = saved.id;
        } catch (e) {
          const msg = e instanceof Error ? e.message : "";
          if (msg === "FILE_TOO_LARGE") {
            return apiError("Image is too large. Max 3 MB.");
          }
          if (msg === "UNSUPPORTED_MIME") {
            return apiError("Unsupported image type.");
          }
          return apiError("Failed to save image");
        }
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body) return apiError("Invalid JSON");
      text = String(body.body ?? "").trim();
    }

    if (!text && !attachmentPath) {
      return apiError("Message cannot be empty");
    }
    if (text.length > 2000) return apiError("Message is too long");

    const db = await getDb();
    const user = await db
      .prepare("SELECT id, name FROM users WHERE id = ? AND is_admin = 0")
      .get<Pick<UserRow, "id" | "name">>(uid);
    if (!user) return apiError("User not found", 404);

    const result = await db
      .prepare(
        "INSERT INTO messages (user_id, sender, body, attachment_path) VALUES (?, 'admin', ?, ?)"
      )
      .run(uid, text, attachmentPath);
    const message = await db
      .prepare("SELECT * FROM messages WHERE id = ?")
      .get<MessageRow>(result.lastInsertRowid);

    // ── Real-time SSE → user ─────────────────────────────────────────────
    emitToUser(uid, {
      id: `msg-${result.lastInsertRowid}`,
      type: "message",
      title: "New message from support",
      body: text ? text.slice(0, 100) : "📎 Attachment",
      occurred_at: new Date().toISOString(),
    });

    // Browser push (works if user's tab is closed) — fire and forget.
    pushUser(db, uid, {
      title: "New message from support",
      body: text ? text.slice(0, 100) : "📎 Attachment",
      url: "/home",
      tag: `msg-support`,
    }).catch(() => {});

    return apiOk({ message });
  } catch (e) {
    return handleAuthError(e);
  }
}
