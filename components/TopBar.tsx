"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Brand from "./Brand";
import { ThemeToggle } from "./ThemeProvider";
import { formatDate } from "@/lib/format";

const LINKS = [
  { href: "/home", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
  { href: "/home/account", label: "Account" },
  { href: "/faq", label: "Help" },
];

const LS_SEEN_KEY = "tradestokes_notif_seen_at";

// ── Audio / haptics ─────────────────────────────────────────────────────────

// Reuse a single AudioContext for the whole session. Creating one per
// notification leaks contexts and hits the browser's ~6-context cap, after
// which `new AudioContext()` throws and the sound silently dies.
let _audioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    if (!_audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      _audioCtx = new Ctor();
    }
    if (_audioCtx.state === "suspended") _audioCtx.resume().catch(() => {});
    return _audioCtx;
  } catch {
    return null;
  }
}

function playNotifSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const tone = (freq: number, start: number, dur: number, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + start + dur,
      );
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    tone(880, 0, 0.22, 0.3);
    tone(660, 0.16, 0.32, 0.2);
  } catch {
    // AudioContext blocked — ignore
  }
}

function vibrate() {
  try {
    if ("vibrate" in navigator) navigator.vibrate([120, 60, 120]);
  } catch {
    // ignore
  }
}

// ── Types ───────────────────────────────────────────────────────────────────

type Notif = {
  id: string;
  type: string;
  title: string;
  body: string;
  occurred_at: string;
};

// ── Component ───────────────────────────────────────────────────────────────

export default function TopBar({
  userName,
  badge,
}: {
  userName: string;
  badge?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // ── SSE real-time connection ───────────────────────────────────────────
  useEffect(() => {
    let es: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout>;

    function connect() {
      es = new EventSource("/api/notifications/stream");

      es.onmessage = (ev) => {
        try {
          const data: Notif = JSON.parse(ev.data);
          setNotifs((prev) => {
            // Dedup by id — newest first, max 30
            const exists = prev.some((n) => n.id === data.id);
            if (exists) return prev;
            return [data, ...prev].slice(0, 30);
          });
          // Every SSE event is a brand-new notification → always alert.
          setUnreadCount((c) => c + 1);
          playNotifSound();
          vibrate();
        } catch {
          // bad frame — ignore
        }
      };

      es.onerror = () => {
        // EventSource auto-reconnects, but we add a manual retry as safety net.
        es?.close();
        retryTimer = setTimeout(connect, 5_000);
      };
    }

    connect();

    return () => {
      es?.close();
      clearTimeout(retryTimer);
    };
  }, []);

  // ── Initial backfill on mount ─────────────────────────────────────────
  // Fetch historical notifications once so the bell isn't empty on page load.
  const backfilled = useRef(false);

  const backfill = useCallback(async () => {
    if (backfilled.current) return;
    backfilled.current = true;

    try {
      if (badge) {
        // Admin: fetch recent activity
        const res = await fetch("/api/admin/notifications");
        if (!res.ok) return;
        const data = await res.json();
        const items: Notif[] = (data.notifs ?? []).map(
          (n: { id: string; kind: string; user_name: string; body: string; occurred_at: string }) => ({
            id: n.id,
            type: n.kind,
            title: `${n.kind === "trade" ? "Trade" : n.kind === "message" ? "Message" : "Withdrawal"} — ${n.user_name}`,
            body: n.body,
            occurred_at: n.occurred_at,
          }),
        );
        setNotifs(items);

        const seenAt = localStorage.getItem(LS_SEEN_KEY);
        const seenTime = seenAt ? new Date(seenAt).getTime() : 0;
        const unread = items.filter(
          (n) => new Date(n.occurred_at).getTime() > seenTime,
        ).length;
        setUnreadCount(unread);
      } else {
        // User: fetch processed withdrawals
        const res = await fetch("/api/withdrawals");
        if (!res.ok) return;
        const data = await res.json();
        const items: Notif[] = ((data.withdrawals ?? []) as {
          id: number;
          amount: number;
          status: string;
          note: string | null;
          processed_at: string | null;
        }[])
          .filter((w) => w.status !== "pending" && w.processed_at)
          .map((w) => ({
            id: `wd-${w.status}-${w.id}`,
            type: w.status === "approved" ? "withdrawal_approved" : "withdrawal_rejected",
            title: `Withdrawal ${w.status}`,
            body: `$${w.amount.toFixed(2)}${w.status === "rejected" && w.note?.trim() ? ` — ${w.note.trim().slice(0, 80)}` : ""}`,
            occurred_at: w.processed_at!,
          }))
          .sort(
            (a, b) =>
              new Date(b.occurred_at).getTime() -
              new Date(a.occurred_at).getTime(),
          )
          .slice(0, 15);

        setNotifs(items);

        const seenAt = localStorage.getItem(LS_SEEN_KEY);
        const seenTime = seenAt ? new Date(seenAt).getTime() : 0;
        const unread = items.filter(
          (n) => new Date(n.occurred_at).getTime() > seenTime,
        ).length;
        setUnreadCount(unread);
      }
    } catch {
      // silent
    }
  }, [badge]);

  useEffect(() => {
    backfill();
  }, [backfill]);

  // ── Click-outside ─────────────────────────────────────────────────────
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node))
        setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node))
        setNotifOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function openNotif() {
    setNotifOpen((o) => !o);
    localStorage.setItem(LS_SEEN_KEY, new Date().toISOString());
    setUnreadCount(0);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initial = userName.charAt(0).toUpperCase();

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <header className="sticky top-0 z-30 backdrop-blur-lg bg-bg/80 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <Brand />
          {badge && (
            <span className="ml-2 text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-gold/15 text-gold border border-gold/30">
              {badge}
            </span>
          )}
        </div>

        {/* Nav links — desktop, users only */}
        {!badge && (
          <nav className="hidden md:flex items-center gap-1">
            {LINKS.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    active
                      ? "bg-bg-raised text-gray-100"
                      : "text-gray-400 hover:text-gray-100 hover:bg-bg-raised/60"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Controls */}
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />

          {/* ── Notification bell ── */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={openNotif}
              className="relative p-2 rounded-lg border border-border bg-bg-raised hover:bg-bg-hover text-gray-300 transition-colors"
              aria-label="Notifications"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path
                  d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"
                  stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round"
                />
                <path
                  d="M10 20a2 2 0 0 0 4 0"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-[68px] sm:top-auto sm:mt-2 w-auto sm:w-80 rounded-xl bg-bg-card border border-border shadow-xl overflow-hidden animate-scale-in z-50">
                <div className="px-4 py-3 border-b border-border">
                  <div className="text-sm font-medium">Notifications</div>
                </div>

                {notifs.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="mx-auto w-10 h-10 rounded-full bg-bg-raised border border-border flex items-center justify-center text-gray-500 mb-2">
                      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                        <path
                          d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"
                          stroke="currentColor" strokeWidth="2"
                          strokeLinecap="round" strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="text-sm text-gray-300 font-medium">
                      You&apos;re all caught up
                    </div>
                    <div className="text-[11px] text-gray-500 mt-1">
                      {badge
                        ? "Trades, messages & withdrawals appear here."
                        : "Withdrawal and trade updates appear here."}
                    </div>
                  </div>
                ) : (
                  <ul className="max-h-80 overflow-y-auto divide-y divide-border/60">
                    {notifs.map((n) => (
                      <NotifRow key={n.id} notif={n} />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Profile dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-bg-raised transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center text-xs font-semibold text-white">
                {initial}
              </div>
              <span className="hidden sm:inline text-sm text-gray-300 max-w-[120px] truncate">
                {userName}
              </span>
              <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 text-gray-500">
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-bg-card border border-border shadow-xl overflow-hidden animate-scale-in">
                <div className="px-4 py-3 border-b border-border">
                  <div className="text-sm font-medium truncate">{userName}</div>
                  <div className="text-xs text-gray-500">
                    {badge ? "Administrator" : "Trader"}
                  </div>
                </div>
                <div className="py-1">
                  {!badge && (
                    <>
                      <MenuLink href="/home/account" label="Account settings" onClose={() => setProfileOpen(false)} />
                      <MenuLink href="/markets" label="Markets" onClose={() => setProfileOpen(false)} />
                    </>
                  )}
                  <button
                    onClick={logout}
                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Hamburger — mobile, users only */}
          {!badge && (
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg hover:bg-bg-raised"
              aria-label="Toggle menu"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                {menuOpen ? (
                  <path d="M6 6l12 12M6 18L18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                )}
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav */}
      {menuOpen && !badge && (
        <div className="md:hidden border-t border-border bg-bg-card animate-fade-in">
          <div className="px-4 py-3 flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-bg-hover">
                {l.label}
              </Link>
            ))}
            <div className="mt-1 pt-2 border-t border-border">
              <ThemeToggle className="sm:hidden w-full justify-start" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

// ── Notification row ────────────────────────────────────────────────────────

const ICON_MAP: Record<string, { icon: React.ReactNode; color: string }> = {
  trade: {
    color: "bg-accent/15 text-accent",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M3 17L8.5 11L13 14L19.5 6.5" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 6h4v4" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  trade_closed: {
    color: "bg-gold/15 text-gold",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M22 12H2M2 12l6-6M2 12l6 6" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  message: {
    color: "bg-purple-500/15 text-purple-400",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
          stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  withdrawal_approved: {
    color: "bg-accent/15 text-accent",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  withdrawal_rejected: {
    color: "bg-red-500/15 text-red-400",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" />
      </svg>
    ),
  },
  withdrawal: {
    color: "bg-gold/15 text-gold",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
        <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
};

function NotifRow({ notif }: { notif: Notif }) {
  const cfg = ICON_MAP[notif.type] ?? ICON_MAP.message;
  return (
    <li className="px-4 py-3 hover:bg-bg-hover/40 transition-colors">
      <div className="flex items-start gap-2.5">
        <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${cfg.color}`}>
          {cfg.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium leading-snug">{notif.title}</div>
          <div className="text-xs text-gray-400 mt-0.5 line-clamp-2">{notif.body}</div>
          <div className="text-[10px] text-gray-600 mt-1">{formatDate(notif.occurred_at)}</div>
        </div>
      </div>
    </li>
  );
}

function MenuLink({ href, label, onClose }: { href: string; label: string; onClose: () => void }) {
  return (
    <Link href={href} onClick={onClose} className="block px-4 py-2 text-sm text-gray-200 hover:bg-bg-hover">
      {label}
    </Link>
  );
}
