import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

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

/**
 * Admin-created user account. Bypasses invitation-code requirement and
 * the per-IP signup rate limit because the admin is doing this on a
 * trusted client. Optional `balance` lets the admin seed the account.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const withdrawPassword =
      typeof body.withdrawPassword === "string" && body.withdrawPassword
        ? body.withdrawPassword
        : password;
    const balance = Number.isFinite(Number(body.balance)) ? Number(body.balance) : 0;

    if (!name || !email || !password) {
      return apiError("Name, email, and password are required.");
    }
    if (password.length < 6) {
      return apiError("Password must be at least 6 characters.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return apiError("Invalid email address.");
    }
    if (balance < 0) {
      return apiError("Balance cannot be negative.");
    }

    const db = await getDb();
    const existing = await db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get<{ id: number }>(email);
    if (existing) return apiError("Email already registered.");

    const [hash, withdrawHash] = await Promise.all([
      bcrypt.hash(password, 10),
      bcrypt.hash(withdrawPassword, 10),
    ]);

    const result = await db
      .prepare(
        `INSERT INTO users (name, email, password_hash, balance, is_admin, withdraw_password)
         VALUES (?, ?, ?, ?, 0, ?)`,
      )
      .run(name, email, hash, balance, withdrawHash);

    return apiOk({
      ok: true,
      user: {
        id: result.lastInsertRowid,
        name,
        email,
        balance,
      },
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
