import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

/**
 * Unified file storage layer.
 *
 * Production (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set):
 *   → uploads go to Supabase Storage (private bucket, auth-gated).
 *
 * Local dev (no Supabase vars):
 *   → files are saved to ./data/uploads/ on your computer.
 *
 * Callers only use saveImage / readImage / deleteImage — the backend is
 * completely transparent to the rest of the app.
 */

// ── Filesystem fallback (local dev) ─────────────────────────────────────────
const UPLOAD_DIR =
  process.env.UPLOADS_DIR?.trim()
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(process.cwd(), "data", "uploads");

async function ensureDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

// ── Supabase Storage (production) ────────────────────────────────────────────
type SupabaseConfig = {
  client: ReturnType<typeof createClient>;
  bucket: string;
};

let _supabase: SupabaseConfig | null | undefined = undefined; // undefined = not yet resolved

function getSupabase(): SupabaseConfig | null {
  if (_supabase !== undefined) return _supabase;

  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET?.trim()) || "attachments";

  if (!url || !key) {
    _supabase = null;
    return null;
  }

  _supabase = {
    // Service-role key bypasses RLS so server-side uploads work without
    // a user session. Never expose this key to the browser.
    client: createClient(url, key, { auth: { persistSession: false } }),
    bucket,
  };
  return _supabase;
}

// ── MIME validation ──────────────────────────────────────────────────────────
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

const ALLOWED_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg":  "jpg",
  "image/png":  "png",
  "image/webp": "webp",
  "image/gif":  "gif",
};

/**
 * Sniff the leading bytes to confirm the upload is actually an image.
 * The Content-Type header can be spoofed — this catches "evil.exe" renamed "photo.jpg".
 */
function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return "image/png";

  // GIF: GIF87a or GIF89a
  if (
    buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61
  ) return "image/gif";

  // WebP: RIFF????WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "image/webp";

  return null;
}

// ── Public API ───────────────────────────────────────────────────────────────
export type SavedFile = { id: string; size: number; mime: string };

export async function saveImage(buffer: Buffer, mimeHint: string): Promise<SavedFile> {
  if (buffer.byteLength === 0) throw new Error("EMPTY_FILE");
  if (buffer.byteLength > MAX_BYTES) throw new Error("FILE_TOO_LARGE");

  const sniffed = sniffMime(buffer);
  if (!sniffed) throw new Error("UNSUPPORTED_MIME");

  const hint = (mimeHint || "").toLowerCase();
  if (hint && ALLOWED_EXT[hint] && hint !== sniffed) throw new Error("UNSUPPORTED_MIME");

  const ext = ALLOWED_EXT[sniffed];
  if (!ext) throw new Error("UNSUPPORTED_MIME");

  const id = `${crypto.randomUUID()}.${ext}`;
  const sb = getSupabase();

  if (sb) {
    const { error } = await sb.client.storage
      .from(sb.bucket)
      .upload(id, buffer, { contentType: sniffed });
    if (error) {
      console.error("[storage] Supabase upload error:", error.message);
      throw new Error("UPLOAD_FAILED");
    }
  } else {
    await ensureDir();
    await fs.writeFile(path.join(UPLOAD_DIR, id), buffer);
  }

  return { id, size: buffer.byteLength, mime: sniffed };
}

export async function readImage(
  id: string,
): Promise<{ buffer: Buffer; mime: string } | null> {
  // Lock down the filename — reject anything that could escape the bucket/directory.
  if (!/^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.test(id)) return null;

  const ext = id.split(".").pop()!.toLowerCase();
  const mime =
    ext === "jpg"  ? "image/jpeg" :
    ext === "png"  ? "image/png"  :
    ext === "webp" ? "image/webp" : "image/gif";

  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.client.storage.from(sb.bucket).download(id);
    if (error || !data) return null;
    const buffer = Buffer.from(await data.arrayBuffer());
    return { buffer, mime };
  } else {
    try {
      const buffer = await fs.readFile(path.join(UPLOAD_DIR, id));
      return { buffer, mime };
    } catch {
      return null;
    }
  }
}

export async function deleteImage(id: string): Promise<void> {
  if (!/^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.test(id)) return;

  const sb = getSupabase();
  if (sb) {
    await sb.client.storage.from(sb.bucket).remove([id]);
  } else {
    try {
      await fs.unlink(path.join(UPLOAD_DIR, id));
    } catch {
      // Already gone — that's fine.
    }
  }
}

export function isValidAttachmentId(id: string | null | undefined): boolean {
  if (!id) return false;
  return /^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.test(id);
}
