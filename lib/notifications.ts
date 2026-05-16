/**
 * In-process SSE event bus for real-time notifications.
 *
 * How it works:
 *   1. When a client connects to `/api/notifications/stream`, we register
 *      their ReadableStreamDefaultController keyed by user ID.
 *   2. When any API route wants to notify a user (or all admins), it calls
 *      `emitToUser` / `emitToAdmins` which writes SSE `data:` frames into
 *      the open connections.
 *   3. The client receives the event and plays a sound / shows a badge.
 *
 * Because this is in-process memory, it only works for a single-instance
 * deployment (Railway default). For multi-instance, swap this out for Redis
 * pub/sub.
 */

export type NotifEvent = {
  id: string;
  type:
    | "message"        // user→admin or admin→user
    | "trade"          // user placed a trade (→ admin)
    | "trade_closed"   // admin closed a trade (→ user)
    | "withdrawal_approved"
    | "withdrawal_rejected";
  title: string;
  body: string;
  occurred_at: string; // ISO 8601
};

// ── Client registry ─────────────────────────────────────────────────────────

type Client = {
  ctrl: ReadableStreamDefaultController;
  isAdmin: boolean;
};

const clients = new Map<number, Set<Client>>();
const encoder = new TextEncoder();

export function addClient(
  userId: number,
  isAdmin: boolean,
  ctrl: ReadableStreamDefaultController,
) {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId)!.add({ ctrl, isAdmin });
}

export function removeClient(
  userId: number,
  ctrl: ReadableStreamDefaultController,
) {
  const set = clients.get(userId);
  if (!set) return;
  for (const c of set) {
    if (c.ctrl === ctrl) {
      set.delete(c);
      break;
    }
  }
  if (set.size === 0) clients.delete(userId);
}

// ── Emit helpers ────────────────────────────────────────────────────────────

function sendTo(clientSet: Iterable<Client>, event: NotifEvent) {
  const frame = `data: ${JSON.stringify(event)}\n\n`;
  const bytes = encoder.encode(frame);
  for (const c of clientSet) {
    try {
      c.ctrl.enqueue(bytes);
    } catch {
      // connection dropped — will be cleaned up on cancel()
    }
  }
}

/** Push an event to a specific user (all their tabs/devices). */
export function emitToUser(userId: number, event: NotifEvent) {
  const set = clients.get(userId);
  if (set) sendTo(set, event);
}

/** Push an event to every connected admin. */
export function emitToAdmins(event: NotifEvent) {
  for (const [, set] of clients) {
    const admins = [...set].filter((c) => c.isAdmin);
    if (admins.length) sendTo(admins, event);
  }
}

/** How many users are currently connected (for diagnostics). */
export function connectedCount(): number {
  let n = 0;
  for (const [, set] of clients) n += set.size;
  return n;
}
