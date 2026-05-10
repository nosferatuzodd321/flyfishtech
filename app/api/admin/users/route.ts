import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiOk, handleAuthError } from "@/lib/api";

const VALID_SORTS = new Set(["newest", "oldest", "name", "balance_desc", "balance_asc"]);

const ORDER_BY: Record<string, string> = {
  newest: "u.created_at DESC",
  oldest: "u.created_at ASC",
  name: "u.name ASC",
  balance_desc: "u.balance DESC",
  balance_asc: "u.balance ASC",
};

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);

    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "50")));
    const search = searchParams.get("search")?.trim() ?? "";
    const sortKey = VALID_SORTS.has(searchParams.get("sort") ?? "") ? (searchParams.get("sort") as string) : "newest";
    const offset = (page - 1) * limit;

    const db = await getDb();

    const whereArgs: unknown[] = [];
    let whereSql = "WHERE u.is_admin = 0";
    if (search) {
      whereSql += " AND (u.name LIKE ? OR u.email LIKE ?)";
      whereArgs.push(`%${search}%`, `%${search}%`);
    }

    const countRow = await db
      .prepare(`SELECT COUNT(*) AS c FROM users u ${whereSql}`)
      .get<{ c: number }>(...whereArgs);
    const total = countRow?.c ?? 0;

    const users = await db
      .prepare(
        `SELECT u.id, u.name, u.email, u.balance, u.created_at, u.is_blocked,
                COALESCE((
                  SELECT COUNT(*) FROM trades t
                  WHERE t.user_id = u.id AND t.status = 'ongoing'
                ), 0) AS active_trades
         FROM users u
         ${whereSql}
         ORDER BY ${ORDER_BY[sortKey]}
         LIMIT ? OFFSET ?`,
      )
      .all(...whereArgs, limit, offset);

    return apiOk({
      users,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
