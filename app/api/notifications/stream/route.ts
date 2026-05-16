import { getCurrentUser } from "@/lib/auth";
import { addClient, removeClient } from "@/lib/notifications";

/**
 * Server-Sent Events endpoint.
 * Authenticated users/admins keep a long-lived connection open.
 * When events fire from API routes, they push data frames into
 * each connected controller.
 *
 * The browser's native EventSource auto-reconnects on network
 * hiccups, so the client is self-healing.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ctrl: ReadableStreamDefaultController<any>;
  let heartbeat: ReturnType<typeof setInterval>;

  const stream = new ReadableStream({
    start(controller) {
      ctrl = controller;
      addClient(user.id, !!user.is_admin, ctrl);

      // Initial comment so the browser knows the stream is live.
      ctrl.enqueue(encoder.encode(": connected\n\n"));

      // Heartbeat every 25 s keeps proxies (Railway, Cloudflare) from
      // closing the idle connection. SSE comments are ignored by EventSource.
      heartbeat = setInterval(() => {
        try {
          ctrl.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, 25_000);
    },

    cancel() {
      clearInterval(heartbeat);
      removeClient(user.id, ctrl);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // nginx/Railway: don't buffer
    },
  });
}
