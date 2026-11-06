import Link from "next/link";
import Brand from "../Brand";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t border-border bg-bg-card/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2">
            <Brand />
            <p className="mt-4 text-sm text-gray-400 leading-relaxed max-w-xs">
              A modern crypto trading platform built for speed, transparency,
              and performance.
            </p>
            <div className="flex items-center gap-3 mt-5">
              <SocialIcon label="Twitter" href="https://twitter.com">
                <path d="M22 5.8a8.5 8.5 0 0 1-2.36.64 4.1 4.1 0 0 0 1.8-2.27 8.24 8.24 0 0 1-2.6 1 4.1 4.1 0 0 0-7 3.74A11.64 11.64 0 0 1 3 4.9a4.1 4.1 0 0 0 1.27 5.48A4.08 4.08 0 0 1 2.4 9.87v.05a4.1 4.1 0 0 0 3.29 4.02 4.1 4.1 0 0 1-1.85.07 4.1 4.1 0 0 0 3.83 2.85A8.23 8.23 0 0 1 2 18.57 11.62 11.62 0 0 0 8.29 20.4c7.54 0 11.67-6.25 11.67-11.67v-.53A8.34 8.34 0 0 0 22 5.8z" />
              </SocialIcon>
              <SocialIcon label="GitHub" href="https://github.com">
                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.1-1.46-1.1-1.46-.9-.61.07-.6.07-.6 1 .07 1.52 1.03 1.52 1.03.89 1.52 2.34 1.08 2.9.83.1-.64.35-1.08.63-1.33-2.22-.26-4.56-1.11-4.56-4.94 0-1.1.39-1.99 1.03-2.69-.1-.26-.45-1.28.1-2.67 0 0 .84-.27 2.75 1.03a9.5 9.5 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.39.2 2.41.1 2.67.64.7 1.03 1.59 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
              </SocialIcon>
              <SocialIcon label="Telegram" href="https://telegram.org">
                <path d="M21.8 4.3 2.4 11.7c-.9.4-.9 1.6.1 1.9l4.8 1.5 1.9 6.1c.3.8 1.3 1 1.9.4l2.7-2.6 4.7 3.5c.6.5 1.6.2 1.8-.6l3.4-15.9c.2-.9-.6-1.6-1.9-1.7z" />
              </SocialIcon>
            </div>
          </div>

          <FooterCol
            title="Product"
            links={[
              { href: "/markets", label: "Markets" },
              { href: "/#features", label: "Features" },
              { href: "/#security", label: "Security" },
              { href: "/register", label: "Get started" },
            ]}
          />
          <FooterCol
            title="Company"
            links={[
              { href: "/about", label: "About" },
              { href: "/faq", label: "FAQ" },
              { href: "/contact", label: "Support" },
            ]}
          />
          <FooterCol
            title="Legal"
            links={[
              { href: "/privacy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
            ]}
          />
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-wrap items-center gap-3 sm:gap-6">
          <TrustBadge
            label="256-bit SSL"
            sub="TLS 1.3 encrypted"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <rect
                  x="4"
                  y="11"
                  width="16"
                  height="10"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M8 11V7a4 4 0 0 1 8 0v4"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            }
          />
          <TrustBadge
            label="SOC 2 Type II"
            sub="Audit in progress"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path
                  d="M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5l8-3z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 12l2 2 4-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <TrustBadge
            label="Cold storage"
            sub="95% offline reserves"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path
                  d="M12 2v20M4 6l16 12M20 6L4 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
          <TrustBadge
            label="Bug bounty"
            sub="Up to $50k rewards"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <circle
                  cx="12"
                  cy="12"
                  r="6"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M8 6V3M16 6V3M8 18v3M16 18v3M6 8H3M6 16H3M18 8h3M18 16h3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
        </div>

        <div className="mt-6 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-gray-500">
          <div>© {year} Tradestokes. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              All systems operational
            </span>
            <span>v1.0.0</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
        {title}
      </div>
      <ul className="space-y-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="text-sm text-gray-400 hover:text-gray-100 transition-colors"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrustBadge({
  label,
  sub,
  icon,
}: {
  label: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-raised border border-border">
      <div className="text-accent shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-gray-200 leading-tight">
          {label}
        </div>
        <div className="text-[10px] text-gray-500 leading-tight">{sub}</div>
      </div>
    </div>
  );
}

function SocialIcon({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      aria-label={label}
      className="w-8 h-8 flex items-center justify-center rounded-lg bg-bg-raised border border-border text-gray-400 hover:text-gray-100 hover:border-accent/40 hover:bg-accent/10 transition-colors"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        {children}
      </svg>
    </a>
  );
}
