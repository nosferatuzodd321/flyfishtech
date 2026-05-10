"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Brand from "./Brand";
import { ThemeToggle } from "./ThemeProvider";

const LINKS = [
  { href: "/home", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
  { href: "/home/account", label: "Account" },
  { href: "/faq", label: "Help" },
];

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
  const profileRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initial = userName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 backdrop-blur-lg bg-bg/80 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Brand />
          {badge && (
            <span className="ml-2 text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-gold/15 text-gold border border-gold/30">
              {badge}
            </span>
          )}
        </div>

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

        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen((o) => !o)}
              className="relative p-2 rounded-lg border border-border bg-bg-raised hover:bg-bg-hover text-gray-300 transition-colors"
              aria-label="Notifications"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path
                  d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10 20a2 2 0 0 0 4 0"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center">
                3
              </span>
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-bg-card border border-border shadow-xl overflow-hidden animate-scale-in">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <div className="text-sm font-medium">Notifications</div>
                  <button className="text-[11px] text-accent hover:underline">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                  <NotifRow
                    title="Trade closed · BTC"
                    body="+$42.18 payout credited to your balance."
                    time="2m ago"
                    accent="accent"
                  />
                  <NotifRow
                    title="Price alert · ETH"
                    body="ETH crossed $3,200 — up 2.4% in the last hour."
                    time="18m ago"
                    accent="gold"
                  />
                  <NotifRow
                    title="Support replied"
                    body="We've answered your message about withdrawals."
                    time="1h ago"
                    accent="accent"
                  />
                  <NotifRow
                    title="Login from new device"
                    body="Safari on iPhone · New York, US"
                    time="yesterday"
                    accent="gray"
                  />
                </div>
                <div className="px-4 py-2 border-t border-border bg-bg-raised/40 text-[11px] text-gray-500 text-center">
                  Manage preferences in Account settings.
                </div>
              </div>
            )}
          </div>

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
                <path
                  d="M6 9l6 6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-bg-card border border-border shadow-xl overflow-hidden animate-scale-in">
                <div className="px-4 py-3 border-b border-border">
                  <div className="text-sm font-medium truncate">{userName}</div>
                  <div className="text-xs text-gray-500 truncate">
                    {badge ? "Administrator" : "Trader"}
                  </div>
                </div>
                <div className="py-1">
                  {!badge && (
                    <>
                      <MenuLink
                        href="/home/account"
                        label="Account settings"
                        onClose={() => setProfileOpen(false)}
                      />
                      <MenuLink
                        href="/markets"
                        label="Markets"
                        onClose={() => setProfileOpen(false)}
                      />
                    </>
                  )}
                  <button
                    onClick={logout}
                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                      <path
                        d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>

          {!badge && (
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg hover:bg-bg-raised"
              aria-label="Toggle menu"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                {menuOpen ? (
                  <path
                    d="M6 6l12 12M6 18L18 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M4 7h16M4 12h16M4 17h16"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          )}
        </div>
      </div>

      {menuOpen && !badge && (
        <div className="md:hidden border-t border-border bg-bg-card animate-fade-in">
          <div className="px-4 py-3 flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-bg-hover"
              >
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

function MenuLink({
  href,
  label,
  onClose,
}: {
  href: string;
  label: string;
  onClose: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClose}
      className="block px-4 py-2 text-sm text-gray-200 hover:bg-bg-hover"
    >
      {label}
    </Link>
  );
}

function NotifRow({
  title,
  body,
  time,
  accent,
}: {
  title: string;
  body: string;
  time: string;
  accent: "accent" | "gold" | "gray";
}) {
  const dotCls =
    accent === "accent"
      ? "bg-accent"
      : accent === "gold"
        ? "bg-gold"
        : "bg-gray-500";
  return (
    <button className="w-full text-left px-4 py-3 hover:bg-bg-hover transition-colors flex gap-3">
      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${dotCls}`} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-gray-100 truncate">
          {title}
        </div>
        <div className="text-[11px] text-gray-400 leading-snug mt-0.5">
          {body}
        </div>
        <div className="text-[10px] text-gray-500 mt-1">{time}</div>
      </div>
    </button>
  );
}
