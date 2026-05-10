"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Brand from "../Brand";
import { ThemeToggle } from "../ThemeProvider";

const LINKS = [
  { href: "/markets", label: "Markets" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Support" },
];

export default function PublicNav({
  authed,
  isAdmin,
}: {
  authed: boolean;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dashHref = isAdmin ? "/admin" : "/home";

  return (
    <header className="sticky top-0 z-40 backdrop-blur-lg bg-bg/75 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Brand />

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

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle />
          {authed ? (
            <Link
              href={dashHref}
              className="px-4 py-1.5 rounded-lg text-sm font-medium bg-accent hover:bg-accent-hover text-white transition-colors"
            >
              {isAdmin ? "Admin Dashboard" : "Dashboard"}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg text-sm text-gray-300 hover:text-gray-100 hover:bg-bg-raised"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="px-4 py-1.5 rounded-lg text-sm font-medium bg-accent hover:bg-accent-hover text-white transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="md:hidden p-2 rounded-lg hover:bg-bg-raised"
          aria-label="Toggle menu"
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
            {open ? (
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
      </div>

      {open && (
        <div className="md:hidden border-t border-border bg-bg-card animate-fade-in">
          <div className="px-4 py-3 flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-bg-hover"
              >
                {l.label}
              </Link>
            ))}
            <div className="border-t border-border mt-1 pt-2 flex flex-col gap-2">
              <ThemeToggle className="self-start" />
              {authed ? (
                <Link
                  href={dashHref}
                  onClick={() => setOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium bg-accent hover:bg-accent-hover text-white text-center"
                >
                  {isAdmin ? "Admin Dashboard" : "Dashboard"}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-bg-hover text-center"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-medium bg-accent hover:bg-accent-hover text-white text-center"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
