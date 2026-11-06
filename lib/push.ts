/**
 * Server-side push notification utilities.
 * Requires NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and
 * optionally VAPID_SUBJECT in environment variables.
 *
 * Generate a key pair with:
 *   npx web-push generate-vapid-keys
 */
import webpush from "web-push";
import type { Db } from "./db";

let _vapidReady = false;

function ensureVapid(): boolean {
  if (_vapidReady) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!pub || !priv) return false;
  const subject =
    process.env.VAPID_SUBJECT?.trim() ?? "mailto:admin@tradestokes.com";
  webpush.setVapidDetails(subject, pub, priv);
  _vapidReady = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  /** URL to open when the notification is clicked. */
  url?: string;
  /** Notification tag — same-tag notifications replace each other. */
  tag?: string;
};

type SubRow = {
  id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
};

async function dispatch(
  subs: SubRow[],
  payload: PushPayload,
  db: Db,
): Promise<void> {
  if (!ensureVapid() || subs.length === 0) return;
  const json = JSON.stringify(payload);
  const expired: number[] = [];

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          json,
          { TTL: 86_400 }, // 24-hour TTL
        );
      } catch (e: unknown) {
        const status = (e as { statusCode?: number })?.statusCode;
        if (status === 410 || status === 404) {
          // Subscription has expired or was revoked — schedule for cleanup.
          expired.push(sub.id);
        } else {
          console.warn("[push] delivery failed:", status, sub.endpoint.slice(0, 40));
        }
      }
    }),
  );

  // Remove dead subscriptions without blocking the caller.
  for (const id of expired) {
    await db
      .prepare("DELETE FROM push_subscriptions WHERE id = ?")
      .run(id)
      .catch(() => {});
  }
}

/** Push a notification to every active subscription for a given user. */
export async function notifyUser(
  db: Db,
  userId: number,
  payload: PushPayload,
): Promise<void> {
  const subs = await db
    .prepare(
      "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?",
    )
    .all<SubRow>(userId);
  if (subs.length === 0) return;
  await dispatch(subs, payload, db);
}

/** Push a notification to every admin's subscriptions. */
export async function notifyAdmins(
  db: Db,
  payload: PushPayload,
): Promise<void> {
  const subs = await db
    .prepare(
      `SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
       FROM push_subscriptions ps
       JOIN users u ON u.id = ps.user_id
       WHERE u.is_admin = 1`,
    )
    .all<SubRow>();
  if (subs.length === 0) return;
  await dispatch(subs, payload, db);
}
