import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

type ThreadRow = {
  user_id: number;
  name: string;
  email: string;
  last_body: string;
  last_at: string;
  last_sender: string;
  message_count: number;
};

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();
    const threads = await db
      .prepare(
        `
        SELECT
          u.id AS user_id,
          u.name,
          u.email,
          m.body AS last_body,
          m.created_at AS last_at,
          m.sender AS last_sender,
          (SELECT COUNT(*) FROM messages m2 WHERE m2.user_id = u.id) AS message_count
        FROM users u
        INNER JOIN messages m ON m.id = (
          SELECT id FROM messages
          WHERE user_id = u.id
          ORDER BY created_at DESC
          LIMIT 1
        )
        WHERE u.is_admin = 0
        ORDER BY m.created_at DESC
        `
      )
      .all<ThreadRow>();
    return apiOk({ threads });
  } catch (e) {
    return handleAuthError(e);
  }
}
