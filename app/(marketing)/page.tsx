import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { fetchPrices } from "@/lib/prices";
import Sparkline from "@/components/public/Sparkline";
import { formatPrice } from "@/lib/format";

export const revalidate = 60;

export default async function LandingPage() {
  const user = await getCurrentUser();
  const { prices } = await fetchPrices();
  const dashHref = user?.is_admin ? "/admin" : "/home";

  return (
    <>
      <Hero authed={!!user} dashHref={dashHref} />
      <LivePricesStrip prices={prices} />
      <Features />
      <Stats />
      <HowItWorks />
      <Security />
      <CTA authed={!!user} dashHref={dashHref} />
    </>
  );
}

function Hero({ authed, dashHref }: { authed: boolean; dashHref: string }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.18),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(234,179,8,0.08),transparent_50%)]" />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-16 sm:pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent/30 bg-accent/10 text-xs text-accent mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Now live · Trade 7 major cryptocurrencies
        </div>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight max-w-3xl mx-auto uppercase leading-tight">
          Trade crypto smarter with{" "}
          <span className="bg-gradient-to-r from-accent to-accent-hover bg-clip-text text-transparent">
            Tradestokes
          </span>
        </h1>
        <p className="mt-5 text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
          A modern trading desk built for speed, transparency, and serious
          performance. Deposit, trade, and cash out — all in one place.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          {authed ? (
            <Link
              href={dashHref}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors shadow-lg shadow-accent/20"
            >
              Go to Dashboard
              <Arrow />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors shadow-lg shadow-accent/20"
              >
                Open an account
                <Arrow />
              </Link>
              <Link
                href="/markets"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bg-card border border-border hover:border-border-strong hover:bg-bg-hover font-medium transition-colors"
              >
                View markets
              </Link>
            </>
          )}
        </div>
        <div className="mt-10 text-xs text-gray-500 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <Check /> No hidden fees
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check /> 24/7 support
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check /> Bank-grade security
          </span>
        </div>
      </div>
    </section>
  );
}

function LivePricesStrip({
  prices,
}: {
  prices: Awaited<ReturnType<typeof fetchPrices>>["prices"];
}) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 mb-20">
      <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
        <div className="px-5 py-3 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="text-sm font-medium">Live Markets</span>
          </div>
          <Link href="/markets" className="text-xs text-accent hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
          {prices.map((p) => {
            const up = (p.change24h ?? 0) >= 0;
            return (
              <div
                key={p.symbol}
                className="p-4 border-r border-b border-border last:border-r-0 sm:[&:nth-child(3n)]:border-r-0 lg:[&:nth-child(3n)]:border-r lg:[&:nth-child(7n)]:border-r-0"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-6 h-6 rounded-full text-[10px] flex items-center justify-center text-white font-bold"
                    style={{ background: p.tint }}
                  >
                    {p.symbol[0]}
                  </div>
                  <span className="text-xs font-semibold">{p.symbol}</span>
                </div>
                <div className="text-sm font-semibold font-mono">
                  {p.price != null ? formatPrice(p.price) : "—"}
                </div>
                {p.change24h != null ? (
                  <div
                    className={`text-[11px] font-medium ${up ? "text-accent" : "text-red-400"}`}
                  >
                    {up ? "+" : ""}
                    {p.change24h.toFixed(2)}%
                  </div>
                ) : (
                  <div className="text-[11px] text-gray-500">—</div>
                )}
                <div className="mt-2">
                  <Sparkline
                    points={p.sparkline}
                    up={up}
                    width={120}
                    height={28}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      title: "Lightning-fast trades",
      body: "Enter and exit positions in under a second. No delays, no queues.",
      icon: (
        <path
          d="M13 3 4 14h7l-1 7 9-11h-7l1-7z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ),
    },
    {
      title: "Transparent pricing",
      body: "What you see is what you pay. No hidden spreads or surprise fees.",
      icon: (
        <>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 7v5l3 2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ),
    },
    {
      title: "Bank-grade security",
      body: "Hashed credentials, encrypted sessions, and hardened infrastructure.",
      icon: (
        <path
          d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ),
    },
    {
      title: "24/7 live support",
      body: "Our team is always a message away — day, night, weekend, holiday.",
      icon: (
        <path
          d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ),
    },
    {
      title: "Multi-chain deposits",
      body: "Fund your account with BTC, ETH, or USDT on TRC20 / ERC20 networks.",
      icon: (
        <>
          <path
            d="M4 7h16M4 12h16M4 17h10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ),
    },
    {
      title: "Portfolio insights",
      body: "Track active and closed trades with clean, actionable analytics.",
      icon: (
        <>
          <path
            d="M3 17l6-6 4 4 8-8M14 7h7v7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
  ];
  return (
    <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
      <SectionHeading
        eyebrow="Features"
        title="Built for serious traders"
        subtitle="Everything you need to trade crypto with confidence — nothing you don't."
      />
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
        {items.map((f) => (
          <div
            key={f.title}
            className="p-6 rounded-2xl bg-bg-card border border-border hover:border-accent/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center mb-4">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                {f.icon}
              </svg>
            </div>
            <h3 className="font-semibold mb-1.5">{f.title}</h3>
            <p className="text-sm text-gray-400 leading-relaxed">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    { value: "$2.4B+", label: "Total trade volume" },
    { value: "180k+", label: "Active traders" },
    { value: "99.99%", label: "Platform uptime" },
    { value: "180+", label: "Countries served" },
  ];
  return (
    <section className="border-y border-border bg-bg-card/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight bg-gradient-to-br from-white to-gray-400 bg-clip-text text-transparent">
              {s.value}
            </div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mt-2">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      t: "Create your account",
      d: "Sign up in under 60 seconds with just your email.",
    },
    {
      n: "02",
      t: "Deposit crypto",
      d: "Send funds to your unique wallet. Balance updates on confirmation.",
    },
    {
      n: "03",
      t: "Start trading",
      d: "Pick a coin, set your amount, and execute. It's that fast.",
    },
  ];
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
      <SectionHeading
        eyebrow="How it works"
        title="Three steps to your first trade"
      />
      <div className="grid md:grid-cols-3 gap-4 mt-12 relative">
        {steps.map((s) => (
          <div
            key={s.n}
            className="relative p-6 rounded-2xl bg-bg-card border border-border"
          >
            <div className="text-xs font-mono font-semibold text-accent">
              {s.n}
            </div>
            <div className="mt-3 font-semibold text-lg">{s.t}</div>
            <div className="mt-2 text-sm text-gray-400 leading-relaxed">
              {s.d}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Security() {
  return (
    <section id="security" className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
      <div className="gradient-border rounded-3xl bg-gradient-to-br from-bg-card to-bg-raised p-8 sm:p-12 grid md:grid-cols-2 gap-8 items-center">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-accent mb-3">
            Security first
          </div>
          <h2 className="text-3xl font-semibold tracking-tight">
            Your funds, locked down by design
          </h2>
          <p className="mt-4 text-gray-400 leading-relaxed">
            We combine industry-standard cryptography with hardened
            infrastructure, isolated session tokens, and encrypted storage at
            rest. Your credentials are never stored in plain text.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            {[
              "bcrypt password hashing",
              "HTTP-only session cookies",
              "TLS 1.3 end-to-end",
              "Isolated cold-wallet reserves",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2 text-gray-300">
                <Check />
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-square max-w-sm mx-auto w-full">
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-accent/20 to-transparent blur-2xl" />
          <div className="relative w-full h-full rounded-3xl border border-border bg-bg-card/80 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-32 h-32 text-accent">
              <path
                d="M100 20 30 45v55c0 40 28 65 70 75 42-10 70-35 70-75V45l-70-25z"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                d="M75 100l18 18 35-40"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

function CTA({ authed, dashHref }: { authed: boolean; dashHref: string }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
      <div className="relative overflow-hidden rounded-3xl p-10 sm:p-16 text-center bg-gradient-to-br from-accent/20 via-bg-card to-bg-card border border-accent/30">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.15),transparent_60%)]" />
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Ready to start trading?
          </h2>
          <p className="mt-3 text-gray-300 max-w-xl mx-auto">
            Join thousands of traders using Tradestokes to move faster and trade
            smarter.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
            {authed ? (
              <Link
                href={dashHref}
                className="px-6 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="px-6 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors"
                >
                  Create free account
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3 rounded-xl border border-border hover:border-border-strong bg-bg-raised/50 font-medium transition-colors"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="text-center">
      <div className="text-xs font-semibold uppercase tracking-wider text-accent">
        {eyebrow}
      </div>
      <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-gray-400 max-w-2xl mx-auto">{subtitle}</p>
      )}
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
      <path
        d="M5 12h14M13 5l7 7-7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-accent">
      <path
        d="M5 12l4 4L19 7"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
