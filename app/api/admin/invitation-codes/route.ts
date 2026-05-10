import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, InvitationCodeRow } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

type CodeWithCount = InvitationCodeRow & { usage_count: number };

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();
    // Pull each code along with the number of users that registered using it.
    const rows = await db
      .prepare(
        `SELECT c.code, c.label, c.created_at,
                COALESCE((SELECT COUNT(*) FROM users u WHERE u.invitation_code = c.code), 0) AS usage_count
         FROM invitation_codes c
         ORDER BY c.created_at DESC`,
      )
      .all<CodeWithCount>();
    return apiOk({ codes: rows });
  } catch (e) {
    return handleAuthError(e);
  }
}

function randomCode(): string {
  // "FFT-" + 6 alphanumeric characters (no lookalikes).
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "FFT-";
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const body = await req.json().catch(() => ({}));
    const count = Math.max(1, Math.min(50, Number(body?.count ?? 1)));
    const label = typeof body?.label === "string" ? body.label.trim() : null;

    const db = await getDb();
    const created: string[] = [];

    for (let i = 0; i < count; i++) {
      // Retry up to 5 times on collision.
      let inserted = false;
      for (let t = 0; t < 5 && !inserted; t++) {
        const code = randomCode();
        try {
          await db
            .prepare(
              "INSERT INTO invitation_codes (code, label) VALUES (?, ?)",
            )
            .run(code, label || null);
          created.push(code);
          inserted = true;
        } catch {
          // Unique constraint hit — retry with another random code.
        }
      }
      if (!inserted) return apiError("Failed to allocate unique code", 500);
    }

    return apiOk({ created });
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    if (!code) return apiError("Missing code");
    const db = await getDb();
    await db
      .prepare("DELETE FROM invitation_codes WHERE code = ?")
      .run(code.toUpperCase());
    return apiOk({ ok: true });
  } catch (e) {
    return handleAuthError(e);
  }
}
