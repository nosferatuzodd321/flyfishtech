import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb, MessageRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { rateLimitOrResponse } from "@/lib/ratelimit";
import { ipGuardResponse } from "@/lib/blocked-ips";
import { saveImage } from "@/lib/storage";
import { isCsrfSafe } from "@/lib/csrf";
import { notifyAdmins } from "@/lib/push";

const GREETING = "Hi, how can we help you?";

export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();

    // Auto-seed an admin greeting on the very first GET so the thread isn't
    // empty when the user opens support for the first time.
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

    // 30 user messages / minute — protects the admin inbox from spam.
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

    // Notify all admins — fire and forget.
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
