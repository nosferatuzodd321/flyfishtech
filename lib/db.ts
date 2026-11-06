import pg from "pg";
import bcrypt from "bcryptjs";

/**
 * PostgreSQL (Neon) client + a thin adapter that keeps the same
 * `.prepare(sql).get/all/run(...args)` surface the rest of the app uses.
 *
 * Key behaviours:
 *   - `?` placeholders are auto-converted to $1, $2, … for pg.
 *   - INSERT statements automatically get `RETURNING id` appended so
 *     `run()` can return `lastInsertRowid` without changing every route.
 *   - Timestamps come back as ISO-8601 Z strings (same shape SQLite gave).
 *   - BIGINT columns are parsed to JS numbers (not strings).
 */

// ── Type parsers — run once at module load ───────────────────────────────────
// pg.types OIDs: 20 = INT8/BIGINT, 1114 = TIMESTAMP, 1184 = TIMESTAMPTZ
pg.types.setTypeParser(20, (val: string) => parseInt(val, 10));

/** Safely parse a Postgres timestamp string; returns null if invalid. */
function safeParseTs(val: string | null, assumeUtc: boolean): string | null {
  if (!val || typeof val !== "string") return null;
  let normalised: string;
  if (assumeUtc) {
    // TIMESTAMP (no tz) — treat as UTC
    normalised = val.replace(" ", "T") + "Z";
  } else {
    // TIMESTAMPTZ — Postgres returns offset as "+HH" or "+HH:MM"; JS Date
    // requires "+HH:MM", so pad bare hour-only offsets (e.g. "+00" → "+00:00").
    normalised = val
      .replace(" ", "T")
      .replace(/([+-]\d{2})$/, "$1:00");
  }
  const d = new Date(normalised);
  if (isNaN(d.getTime())) {
    console.warn("[db] Invalid timestamp from pg:", val);
    return null;
  }
  return d.toISOString();
}

pg.types.setTypeParser(1114, (val: string) => safeParseTs(val, true));
pg.types.setTypeParser(1184, (val: string) => safeParseTs(val, false));

// ── Pool singleton ────────────────────────────────────────────────────────────
let _pool: pg.Pool | null = null;
let _initPromise: Promise<void> | null = null;

function getPool(): pg.Pool {
  if (_pool) return _pool;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to the environment variables.",
    );
  }

  _pool = new pg.Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Neon and most hosted Postgres require SSL.
    ssl: { rejectUnauthorized: false },
  });

  // Surface unexpected pool errors instead of crashing silently.
  _pool.on("error", (err) => {
    console.error("[db] Pool error:", err.message);
  });

  return _pool;
}

// ── Schema initialisation ─────────────────────────────────────────────────────
async function runInit(pool: pg.Pool) {
  const client = await pool.connect();
  try {
    // Users
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id               SERIAL PRIMARY KEY,
        name             TEXT    NOT NULL,
        email            TEXT    NOT NULL UNIQUE,
        password_hash    TEXT    NOT NULL,
        balance          DOUBLE PRECISION NOT NULL DEFAULT 0,
        is_admin         SMALLINT NOT NULL DEFAULT 0,
        is_blocked       SMALLINT NOT NULL DEFAULT 0,
        blocked_at       TIMESTAMPTZ,
        withdraw_password TEXT,
        invitation_code  TEXT,
        last_ip          TEXT,
        last_support_seen_at TIMESTAMPTZ,
        created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Trades
    await client.query(`
      CREATE TABLE IF NOT EXISTS trades (
        id           SERIAL PRIMARY KEY,
        user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        coin         TEXT    NOT NULL,
        amount       DOUBLE PRECISION NOT NULL,
        status       TEXT    NOT NULL DEFAULT 'ongoing',
        multiplier   DOUBLE PRECISION,
        payout       DOUBLE PRECISION,
        side         TEXT,
        leverage     DOUBLE PRECISION,
        entry_price  DOUBLE PRECISION,
        exit_price   DOUBLE PRECISION,
        started_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        closed_at    TIMESTAMPTZ
      )
    `);

    // Messages
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id              SERIAL PRIMARY KEY,
        user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sender          TEXT    NOT NULL,
        body            TEXT    NOT NULL,
        attachment_path TEXT,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Invitation codes
    await client.query(`
      CREATE TABLE IF NOT EXISTS invitation_codes (
        code       TEXT PRIMARY KEY,
        label      TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Withdrawals
    await client.query(`
      CREATE TABLE IF NOT EXISTS withdrawals (
        id              SERIAL PRIMARY KEY,
        user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount          DOUBLE PRECISION NOT NULL,
        method          TEXT NOT NULL DEFAULT 'bank',
        bank_name       TEXT NOT NULL DEFAULT '',
        account_holder  TEXT NOT NULL DEFAULT '',
        account_number  TEXT NOT NULL DEFAULT '',
        ifsc            TEXT NOT NULL DEFAULT '',
        wallet_address  TEXT,
        network         TEXT,
        status          TEXT NOT NULL DEFAULT 'pending',
        note            TEXT,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        processed_at    TIMESTAMPTZ
      )
    `);

    // Add new columns if they don't exist (migration for existing DBs)
    const migrateCols = [
      "ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS method TEXT NOT NULL DEFAULT 'bank'",
      "ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS wallet_address TEXT",
      "ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS network TEXT",
      // Timestamps on trades — added after initial deploy; backfill with NOW()
      // for any pre-existing rows so formatDate never receives null.
      "ALTER TABLE trades ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ NOT NULL DEFAULT NOW()",
      "ALTER TABLE trades ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ",
      // Track edits on messages so admin UI can show "(edited)".
      "ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ",
    ];
    for (const q of migrateCols) {
      await client.query(q).catch(() => {});
    }

    // Blocked IPs
    await client.query(`
      CREATE TABLE IF NOT EXISTS blocked_ips (
        ip         TEXT PRIMARY KEY,
        user_id    INTEGER,
        blocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // App settings (key-value store)
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Push notification subscriptions
    await client.query(`
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id         SERIAL PRIMARY KEY,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        endpoint   TEXT NOT NULL,
        p256dh     TEXT NOT NULL,
        auth       TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(user_id, endpoint)
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subscriptions(user_id)"
    );

    // Indexes
    const indexes = [
      "CREATE INDEX IF NOT EXISTS idx_trades_user       ON trades(user_id)",
      "CREATE INDEX IF NOT EXISTS idx_trades_status     ON trades(status)",
      "CREATE INDEX IF NOT EXISTS idx_trades_user_status ON trades(user_id, status)",
      "CREATE INDEX IF NOT EXISTS idx_trades_started    ON trades(started_at DESC)",
      "CREATE INDEX IF NOT EXISTS idx_messages_user     ON messages(user_id)",
      "CREATE INDEX IF NOT EXISTS idx_messages_created  ON messages(created_at DESC)",
      "CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON withdrawals(status)",
      "CREATE INDEX IF NOT EXISTS idx_withdrawals_user  ON withdrawals(user_id)",
      "CREATE INDEX IF NOT EXISTS idx_withdrawals_created ON withdrawals(created_at DESC)",
      "CREATE INDEX IF NOT EXISTS idx_users_created     ON users(created_at DESC)",
    ];
    for (const idx of indexes) await client.query(idx);

    // ── Seed admin ────────────────────────────────────────────────────────────
    if (
      process.env.NODE_ENV === "production" &&
      !process.env.ADMIN_EMAIL &&
      !process.env.ADMIN_PASSWORD
    ) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD must be set in production. " +
          "Add them to your hosting environment variables.",
      );
    }

    const seedEmail = (process.env.ADMIN_EMAIL ?? "admin@tradestokes.com")
      .trim()
      .toLowerCase();
    const seedPassword = process.env.ADMIN_PASSWORD ?? "admin123";
    const seedWithdrawPassword =
      process.env.ADMIN_WITHDRAW_PASSWORD ?? seedPassword;

    const existing = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [seedEmail],
    );
    if (existing.rows.length === 0) {
      const hash = bcrypt.hashSync(seedPassword, 10);
      const withdrawHash = bcrypt.hashSync(seedWithdrawPassword, 10);
      await client.query(
        `INSERT INTO users (name, email, password_hash, is_admin, withdraw_password)
         VALUES ($1, $2, $3, 1, $4)`,
        ["Admin", seedEmail, hash, withdrawHash],
      );
    }

    // ── Migrate plain-text withdraw passwords (bcrypt hashes start with $2) ──
    const plainRows = await client.query(
      "SELECT id, withdraw_password FROM users WHERE withdraw_password IS NOT NULL AND withdraw_password NOT LIKE '$2%'",
    );
    for (const row of plainRows.rows) {
      const hashed = bcrypt.hashSync(String(row.withdraw_password), 10);
      await client.query("UPDATE users SET withdraw_password = $1 WHERE id = $2", [
        hashed,
        row.id,
      ]);
    }
  } finally {
    client.release();
  }
}

async function ensureInit(pool: pg.Pool) {
  if (!_initPromise) {
    _initPromise = runInit(pool).catch((e) => {
      _initPromise = null;
      throw e;
    });
  }
  return _initPromise;
}

// ── SQL helpers ───────────────────────────────────────────────────────────────

/** Convert SQLite `?` positional placeholders to PostgreSQL `$1, $2, …`. */
function convertPlaceholders(sql: string): string {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

/** Normalise args: support both spread positional and single-object forms. */
function toArray(args: unknown[]): unknown[] {
  if (
    args.length === 1 &&
    typeof args[0] === "object" &&
    args[0] !== null &&
    !Array.isArray(args[0])
  ) {
    return Object.values(args[0] as Record<string, unknown>);
  }
  return args as unknown[];
}

// ── Public types ──────────────────────────────────────────────────────────────
export type Statement = {
  get: <T = Record<string, unknown>>(...args: unknown[]) => Promise<T | undefined>;
  all: <T = Record<string, unknown>>(...args: unknown[]) => Promise<T[]>;
  run: (...args: unknown[]) => Promise<{ changes: number; lastInsertRowid: number }>;
};

export type Db = {
  prepare: (sql: string) => Statement;
  exec: (sql: string) => Promise<void>;
  transaction: <T>(fn: (db: Db) => Promise<T>) => () => Promise<T>;
};

// ── Adapter builder ───────────────────────────────────────────────────────────
type Queryable = {
  query: (sql: string, values?: unknown[]) => Promise<pg.QueryResult>;
};

// Tables whose primary key is NOT an integer `id` column. Auto-appending
// `RETURNING id` to inserts on these would produce invalid SQL.
const TABLES_WITHOUT_ID = new Set([
  "invitation_codes", // PK: code
  "app_settings",     // PK: key
  "blocked_ips",      // PK: ip
]);

function getInsertTable(sql: string): string | null {
  const m = sql.match(/^\s*INSERT\s+INTO\s+"?(\w+)"?/i);
  return m ? m[1].toLowerCase() : null;
}

function buildStatements(queryable: Queryable, rawSql: string): Statement {
  const pgSql = convertPlaceholders(rawSql.trim());
  // Auto-append RETURNING id for INSERT so lastInsertRowid works without
  // touching every route that calls `.run()` after an insert — but skip
  // tables that don't have an `id` column, and skip if the caller already
  // wrote their own RETURNING clause.
  const insertTable = getInsertTable(pgSql);
  const alreadyHasReturning = /\bRETURNING\b/i.test(pgSql);
  const wantsReturningId =
    !!insertTable &&
    !alreadyHasReturning &&
    !TABLES_WITHOUT_ID.has(insertTable);
  const runSql = wantsReturningId
    ? pgSql.replace(/;?\s*$/, "") + " RETURNING id"
    : pgSql;

  return {
    async get<T = Record<string, unknown>>(...args: unknown[]) {
      const r = await queryable.query(pgSql, toArray(args));
      return (r.rows[0] as T | undefined);
    },
    async all<T = Record<string, unknown>>(...args: unknown[]) {
      const r = await queryable.query(pgSql, toArray(args));
      return r.rows as T[];
    },
    async run(...args: unknown[]) {
      const r = await queryable.query(runSql, toArray(args));
      return {
        changes: r.rowCount ?? 0,
        lastInsertRowid: wantsReturningId ? Number(r.rows[0]?.id ?? 0) : 0,
      };
    },
  };
}

function buildDb(pool: pg.Pool): Db {
  return {
    prepare(sql: string): Statement {
      return buildStatements(pool, sql);
    },

    async exec(sql: string) {
      await pool.query(sql);
    },

    transaction<T>(fn: (db: Db) => Promise<T>) {
      return async () => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");

          const txDb: Db = {
            prepare(sql: string): Statement {
              return buildStatements(client, sql);
            },
            async exec(sql: string) {
              await client.query(sql);
            },
            transaction() {
              throw new Error("Nested transactions are not supported");
            },
          };

          const result = await fn(txDb);
          await client.query("COMMIT");
          return result;
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      };
    },
  };
}

// ── Public API ────────────────────────────────────────────────────────────────
export async function getDb(): Promise<Db> {
  const pool = getPool();
  await ensureInit(pool);
  return buildDb(pool);
}

// ── Row types (unchanged from SQLite version) ─────────────────────────────────
export type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  balance: number;
  is_admin: number;
  created_at: string;
  withdraw_password: string | null;
  invitation_code: string | null;
  last_ip: string | null;
  last_support_seen_at: string | null;
  is_blocked: number;
  blocked_at: string | null;
};

export type TradeRow = {
  id: number;
  user_id: number;
  coin: string;
  amount: number;
  status: "ongoing" | "closed";
  multiplier: number | null;
  payout: number | null;
  started_at: string;
  closed_at: string | null;
  side: "long" | "short" | null;
  leverage: number | null;
  entry_price: number | null;
  exit_price: number | null;
};

export type MessageRow = {
  id: number;
  user_id: number;
  sender: "user" | "admin";
  body: string;
  created_at: string;
  edited_at: string | null;
  attachment_path: string | null;
};

export type InvitationCodeRow = {
  code: string;
  label: string | null;
  created_at: string;
};

export type WithdrawalRow = {
  id: number;
  user_id: number;
  amount: number;
  method: "bank" | "crypto";
  bank_name: string;
  account_holder: string;
  account_number: string;
  ifsc: string;
  wallet_address: string | null;
  network: string | null;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created_at: string;
  processed_at: string | null;
};

export type BlockedIpRow = {
  ip: string;
  user_id: number | null;
  blocked_at: string;
};
