"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Brand from "./Brand";
import { ThemeToggle } from "./ThemeProvider";
import { formatDate } from "@/lib/format";
import type { AdminNotif } from "@/app/api/admin/notifications/route";

const LINKS = [
  { href: "/home", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
  { href: "/home/account", label: "Account" },
  { href: "/faq", label: "Help" },
];

const LS_SEEN_KEY = "tradilium_notif_seen_at";

// ── Audio / haptics ───────────────────────────────────────────────────────────

function playNotifSound() {
  try {
    const ctx = new AudioContext();
    function tone(freq: number, start: number, dur: number, vol: number) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    }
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

// ── Types ─────────────────────────────────────────────────────────────────────

type UserNotif = {
  id: number;
  amount: number;
  status: "approved" | "rejected";
  note: string | null;
  processed_at: string;
};

// ── Component ─────────────────────────────────────────────────────────────────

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

  // Admin bell state
  const [adminNotifs, setAdminNotifs] = useState<AdminNotif[]>([]);
  // User bell state
  const [userNotifs, setUserNotifs] = useState<UserNotif[]>([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  // On first fetch we don't play sound (page just loaded). After that, any
  // increase in the unread count triggers sound + vibration.
  const initialFetchDone = useRef(false);
  const lastUnreadRef = useRef(0);

  // ── Admin notifications ───────────────────────────────────────────────────
  const fetchAdminNotifs = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications");
      if (!res.ok) return;
      const data = await res.json();
      const notifs: AdminNotif[] = data.notifs ?? [];

      setAdminNotifs(notifs);

      // Unread = items that arrived after we last opened the bell
      const seenTime = (() => {
        const s = localStorage.getItem(LS_SEEN_KEY);
        return s ? new Date(s).getTime() : 0;
      })();
      const unread = notifs.filter(
        (n) => new Date(n.occurred_at).getTime() > seenTime,
      ).length;

      if (initialFetchDone.current && unread > lastUnreadRef.current) {
        playNotifSound();
        vibrate();
      }
      initialFetchDone.current = true;
      lastUnreadRef.current = unread;
      setUnreadCount(unread);
    } catch {
      // network hiccup — silent
    }
  }, []);

  // ── User notifications ────────────────────────────────────────────────────
  const fetchUserNotifs = useCallback(async () => {
    try {
      const res = await fetch("/api/withdrawals");
      if (!res.ok) return;
      const data = await res.json();
      const withdrawals: {
        id: number;
        amount: number;
        status: string;
        note: string | null;
        processed_at: string | null;
      }[] = data.withdrawals ?? [];

      const processed: UserNotif[] = withdrawals
        .filter((w) => w.status !== "pending" && w.processed_at)
        .map((w) => ({
          id: w.id,
          amount: w.amount,
          status: w.status as "approved" | "rejected",
          note: w.note,
          processed_at: w.processed_at!,
        }))
        .sort(
          (a, b) =>
            new Date(b.processed_at).getTime() -
            new Date(a.processed_at).getTime(),
        )
        .slice(0, 10);

      setUserNotifs(processed);

      const seenTime = (() => {
        const s = localStorage.getItem(LS_SEEN_KEY);
        return s ? new Date(s).getTime() : 0;
      })();
      const unread = processed.filter(
        (n) => new Date(n.processed_at).getTime() > seenTime,
      ).length;

      if (initialFetchDone.current && unread > lastUnreadRef.current) {
        playNotifSound();
        vibrate();
      }
      initialFetchDone.current = true;
      lastUnreadRef.current = unread;
      setUnreadCount(unread);
    } catch {
      // silent
    }
  }, []);

  // ── Start polling ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetch = badge ? fetchAdminNotifs : fetchUserNotifs;
    fetch(); // run immediately
    const id = setInterval(fetch, 15_000); // poll every 15 s
    return () => clearInterval(id);
  }, [badge, fetchAdminNotifs, fetchUserNotifs]);

  // ── Click-outside ─────────────────────────────────────────────────────────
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
    lastUnreadRef.current = 0;
    setUnreadCount(0);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initial = userName.charAt(0).toUpperCase();
  const hasNotifs = badge ? adminNotifs.length > 0 : userNotifs.length > 0;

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

          {/* Notification bell */}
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
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown — full-width fixed on mobile, absolute on sm+ */}
            {notifOpen && (
              <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-[68px] sm:top-auto sm:mt-2 w-auto sm:w-80 rounded-xl bg-bg-card border border-border shadow-xl overflow-hidden animate-scale-in z-50">
                <div className="px-4 py-3 border-b border-border">
                  <div className="text-sm font-medium">Notifications</div>
                </div>

                {!hasNotifs ? (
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
                        ? "New trades, messages & withdrawals appear here."
                        : "Withdrawal updates will show up here."}
                    </div>
                  </div>
                ) : badge ? (
                  /* ── Admin list ── */
                  <ul className="max-h-80 overflow-y-auto divide-y divide-border/60">
                    {adminNotifs.map((n) => (
                      <AdminNotifRow key={n.id} notif={n} />
                    ))}
                  </ul>
                ) : (
                  /* ── User list ── */
                  <ul className="max-h-80 overflow-y-auto divide-y divide-border/60">
                    {userNotifs.map((n) => (
                      <UserNotifRow key={n.id} notif={n} />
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
                  <div className="text-xs text-gray-500">{badge ? "Administrator" : "Trader"}</div>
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

// ── Admin notification row ────────────────────────────────────────────────────

const KIND_ICON: Record<AdminNotif["kind"], React.ReactNode> = {
  trade: (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
      <path d="M3 17L8.5 11L13 14L19.5 6.5" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 6h4v4" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  message: (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
      <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  withdrawal: (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
      <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

const KIND_COLOR: Record<AdminNotif["kind"], string> = {
  trade: "bg-accent/15 text-accent",
  message: "bg-gold/15 text-gold",
  withdrawal: "bg-purple-500/15 text-purple-400",
};

const KIND_LABEL: Record<AdminNotif["kind"], string> = {
  trade: "New trade",
  message: "Message",
  withdrawal: "Withdrawal request",
};

function AdminNotifRow({ notif }: { notif: AdminNotif }) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-2.5">
        <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${KIND_COLOR[notif.kind]}`}>
          {KIND_ICON[notif.kind]}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            {KIND_LABEL[notif.kind]}
          </div>
          <div className="text-sm font-medium mt-0.5">{notif.user_name}</div>
          <div className="text-xs text-gray-400 mt-0.5 line-clamp-2">{notif.body}</div>
          <div className="text-[10px] text-gray-600 mt-1">{formatDate(notif.occurred_at)}</div>
        </div>
      </div>
    </li>
  );
}

// ── User notification row ─────────────────────────────────────────────────────

function UserNotifRow({ notif }: { notif: UserNotif }) {
  const approved = notif.status === "approved";
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-2.5">
        <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${approved ? "bg-accent/15 text-accent" : "bg-red-500/15 text-red-400"}`}>
          {approved ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
              <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">
            Withdrawal{" "}
            <span className={approved ? "text-accent" : "text-red-400"}>
              {notif.status}
            </span>
          </div>
          <div className="text-xs text-gray-400 mt-0.5">
            ${notif.amount.toFixed(2)} · {formatDate(notif.processed_at)}
          </div>
          {!approved && notif.note?.trim() && (
            <div className="text-[11px] text-gray-500 mt-1 line-clamp-2">
              {notif.note.trim()}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function MenuLink({ href, label, onClose }: { href: string; label: string; onClose: () => void }) {
  return (
    <Link href={href} onClick={onClose} className="block px-4 py-2 text-sm text-gray-200 hover:bg-bg-hover">
      {label}
    </Link>
  );
}
