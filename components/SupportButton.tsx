"use client";

import { useEffect, useState } from "react";
import SupportModal from "./modals/SupportModal";

// Fixed bottom-right button shown on every authenticated page. We keep the
// modal mounted only when needed so the polling interval inside it doesn't
// run while the user isn't using support.
export default function SupportButton() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function ping() {
      try {
        const res = await fetch("/api/messages/unread", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const d = await res.json();
        if (!cancelled) setUnread(d.unread ?? 0);
      } catch {
        // ignore — non-essential signal
      }
    }

    ping();
    const i = setInterval(ping, 15_000);
    return () => {
      cancelled = true;
      clearInterval(i);
    };
  }, []);

  // Reset unread count when the user opens the panel and tell the server
  // we've seen everything up to now so the badge stays in sync across tabs.
  useEffect(() => {
    if (!open) return;
    setUnread(0);
    fetch("/api/messages/unread", { method: "POST" }).catch(() => {});
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open support"
        className="fixed bottom-5 right-5 z-40 group flex items-center gap-2 pl-3.5 pr-4 py-3 rounded-full bg-accent hover:bg-accent-hover text-white shadow-lg shadow-accent/30 transition-all hover:-translate-y-0.5"
      >
        <span className="relative inline-flex">
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
            <path
              d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          {unread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center border border-bg">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </span>
        <span className="text-sm font-semibold hidden sm:inline">Support</span>
      </button>
      <SupportModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
