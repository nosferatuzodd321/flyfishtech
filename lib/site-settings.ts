import { getDb } from "./db";

/**
 * Tiny key/value site-settings layer. The only setting today is `site_closed`
 * — a global kill-switch the admin can flip to put non-admin users into a
 * read-only "the site is currently closed" state.
 *
 * Reads go through a 5-second in-memory cache so we don't hit SQLite on every
 * request render. Single-instance only (matches our deployment model).
 */

export type SiteSettings = {
  closed: boolean;
  closedMessage: string;
  closedAt: string | null;
};

const DEFAULTS: SiteSettings = {
  closed: false,
  closedMessage:
    "We're temporarily closed for maintenance. Please check back shortly — your balance and trade history are safe.",
  closedAt: null,
};

let _cache: SiteSettings | null = null;
let _loadedAt = 0;
const TTL_MS = 5_000;

async function readAll(): Promise<SiteSettings> {
  const db = await getDb();
  const rows = await db
    .prepare("SELECT key, value FROM app_settings")
    .all<{ key: string; value: string }>();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    closed: map.get("site_closed") === "1",
    closedMessage: map.get("site_closed_message") ?? DEFAULTS.closedMessage,
    closedAt: map.get("site_closed_at") ?? null,
  };
}

export async function getSiteSettings(force = false): Promise<SiteSettings> {
  const now = Date.now();
  if (!force && _cache && now - _loadedAt < TTL_MS) return _cache;
  _cache = await readAll();
  _loadedAt = now;
  return _cache;
}

/** Cheap boolean lookup used on the hot path. */
export async function isSiteClosed(): Promise<boolean> {
  return (await getSiteSettings()).closed;
}

export async function setSiteClosed(
  closed: boolean,
  message?: string,
): Promise<SiteSettings> {
  const db = await getDb();
  await db
    .prepare(
      "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, NOW()) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    )
    .run("site_closed", closed ? "1" : "0");
  if (closed) {
    await db
      .prepare(
        "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, NOW()) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
      )
      .run("site_closed_at", new Date().toISOString());
  }
  if (typeof message === "string" && message.trim()) {
    await db
      .prepare(
        "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, NOW()) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
      )
      .run("site_closed_message", message.trim().slice(0, 500));
  }
  invalidateSiteSettings();
  return getSiteSettings(true);
}

export function invalidateSiteSettings() {
  _cache = null;
  _loadedAt = 0;
}
