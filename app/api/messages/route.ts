import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb, MessageRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { saveImage } from "@/lib/storage";
import { isCsrfSafe } from "@/lib/csrf";
import { notifyAdmins } from "@/lib/push";
import { emitToAdmins } from "@/lib/notifications";

const GREETING = "Hi, how can we help you?";

export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();

    const existing = await db
      .prepare("SELECT id FROM messages WHERE user_id = ? LIMIT 1")
      .get(user.id);
    if (!existing) {
      await db
        .prepare(
          "INSERT INTO messages (user_id, sender, body) VALUES (?, 'admin', ?)",
        )
        .run(user.id, GREETING);
    }

    const messages = await db
      .prepare(
        "SELECT * FROM messages WHERE user_id = ? ORDER BY created_at ASC",
      )
      .all<MessageRow>(user.id);

    // Record when the user last viewed support so the admin can show "Seen".
    await db
      .prepare("UPDATE users SET last_support_seen_at = NOW() WHERE id = ?")
      .run(user.id);

    return apiOk({ messages });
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
      { bucket: "messages:create", limit: 30, windowMs: 60_000 },
      "You're sending messages too quickly.",
    );
    if (limited) return limited;

    const user = await requireUser();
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
            return apiError("Unsupported image type. Use JPG, PNG, or WebP.");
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
    const result = await db
      .prepare(
        "INSERT INTO messages (user_id, sender, body, attachment_path) VALUES (?, 'user', ?, ?)",
      )
      .run(user.id, text, attachmentPath);
    const message = await db
      .prepare("SELECT * FROM messages WHERE id = ?")
      .get<MessageRow>(result.lastInsertRowid);

    // ── Real-time SSE → admin ────────────────────────────────────────────
    emitToAdmins({
      id: `msg-${result.lastInsertRowid}`,
      type: "message",
      title: `Message from ${user.name}`,
      body: text ? text.slice(0, 100) : "📎 Attachment",
      occurred_at: new Date().toISOString(),
    });

    // Browser push (works even if admin's tab is closed) — fire and forget.
    notifyAdmins(db, {
      title: `Message from ${user.name}`,
      body: text ? text.slice(0, 100) : "📎 Attachment",
      url: "/admin",
      tag: `msg-${user.id}`,
    }).catch(() => {});

    return apiOk({ message });
  } catch (e) {
    return handleAuthError(e);
  }
}
