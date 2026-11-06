"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TopBar from "./TopBar";
import DepositModal from "./modals/DepositModal";
import WithdrawModal from "./modals/WithdrawModal";
import SupportModal from "./modals/SupportModal";
import TradesTabs from "./TradesTabs";
import LivePricesPanel from "./LivePricesPanel";
import WithdrawalsHistory from "./WithdrawalsHistory";
import PushSubscribeButton from "./PushSubscribeButton";
import { useToast } from "./Toast";
import { formatUsd } from "@/lib/format";

type User = {
  id: number;
  name: string;
  email: string;
  balance: number;
};

export type Trade = {
  id: number;
  coin: string;
  amount: number;
  status: "ongoing" | "closed";
  multiplier: number | null;
  payout: number | null;
  started_at: string;
  closed_at: string | null;
  side: "long" | "short" | null;
  leverage: number | null;
  entry_price: number | null;
  exit_price: number | null;
};

export default function UserDashboard({ user: initialUser }: { user: User }) {
  const [user, setUser] = useState(initialUser);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [meRes, tradesRes] = await Promise.all([
        fetch("/api/me"),
        fetch("/api/trades"),
      ]);
      if (meRes.ok) {
        const m = await meRes.json();
        setUser((u) => ({ ...u, balance: m.balance, name: m.name }));
      }
      if (tradesRes.ok) {
        const t = await tradesRes.json();
        if (Array.isArray(t.trades)) setTrades(t.trades);
      }
    } catch {
      // Transient network error — keep the last known state, try again next tick.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Poll every 15s, but skip while the tab is backgrounded to avoid
    // needless DB load, and refresh immediately when it regains focus.
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      refresh();
    }, 15000);
    const onVis = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  const active = trades.filter((t) => t.status === "ongoing");
  const closed = trades.filter((t) => t.status === "closed");
  const totalInvested = active.reduce((s, t) => s + t.amount, 0);
  const totalProfit = closed.reduce(
    (s, t) => s + ((t.payout ?? 0) - t.amount),
    0
  );

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar userName={user.name} />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <BalanceHero
          balance={user.balance}
          name={user.name}
          onDeposit={() => setDepositOpen(true)}
          onTrade={() => router.push("/home/trade")}
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-6">
          <StatCard
            label="Active Trades"
            value={String(active.length)}
            sub={`${formatUsd(totalInvested)} invested`}
            tint="accent"
          />
          <StatCard
            label="Total Profit"
            value={formatUsd(totalProfit)}
            sub={`${closed.length} closed trade${closed.length === 1 ? "" : "s"}`}
            tint={totalProfit >= 0 ? "accent" : "red"}
          />
          <StatCard
            label="Portfolio Value"
            value={formatUsd(user.balance + totalInvested)}
            sub="Balance + active"
            tint="gold"
          />
          <StatCard
            label="Member Since"
            value="2026"
            sub="Verified trader"
            tint="default"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-4">
          <ActionButton
            label="Deposit"
            onClick={() => setDepositOpen(true)}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M12 5v14M5 12l7 7 7-7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            accent
          />
          <ActionButton
            label="Withdraw"
            onClick={() => setWithdrawOpen(true)}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <ActionButton
            label="Support"
            onClick={() => setSupportOpen(true)}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <ActionButton
            label="Trade"
            onClick={() => router.push("/home/trade")}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M3 17l6-6 4 4 8-8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 7h7v7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            accent
          />
        </div>

        {/* Secondary actions */}
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <SecondaryAction
            label="Convert"
            sub="Swap between coins instantly"
            href="/home/convert"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M7 7h11l-3-3M17 17H6l3 3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <SecondaryAction
            label="Earn"
            sub="Stake & earn up to 8% APY"
            href="/home/earn"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M12 2v20M17 5H9.5a3.5 3.5 0 1 0 0 7h5a3.5 3.5 0 1 1 0 7H6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
          <SecondaryAction
            label="Send"
            sub="Send crypto to a wallet"
            href="/home/send"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <SecondaryAction
            label="Refer"
            sub="Invite friends, earn $10"
            href="/home/refer"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path
                  d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 11h-6M19 8v6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
        </div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-6 mt-8">
          <TradesTabs trades={trades} loading={loading} />
          <div className="space-y-6">
            <LivePricesPanel />
            <ReferCard />
          </div>
        </div>

        <div className="mt-6">
          <WithdrawalsHistory />
        </div>

        <div className="mt-4 flex justify-end pb-2">
          <PushSubscribeButton />
        </div>
      </main>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        balance={user.balance}
        onSuccess={refresh}
      />
      <SupportModal open={supportOpen} onClose={() => setSupportOpen(false)} />
    </div>
  );
}

function BalanceHero({
  balance,
  name,
  onDeposit,
  onTrade,
}: {
  balance: number;
  name: string;
  onDeposit: () => void;
  onTrade: () => void;
}) {
  return (
    <div className="gradient-border rounded-2xl overflow-hidden bg-gradient-to-br from-bg-card via-bg-card to-[#0f1b26] animate-slide-up">
      <div className="relative p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.18),transparent_60%)]" />
        <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-400 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Account Balance
            </div>
            <div className="mt-2 flex items-baseline gap-2 flex-wrap">
              <span className="text-4xl sm:text-5xl font-semibold tracking-tight">
                {formatUsd(balance)}
              </span>
              <span className="text-sm text-gray-500">USD</span>
            </div>
            <div className="mt-3 text-sm text-gray-400">
              Welcome back, {name.split(" ")[0]}.
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onDeposit}
              className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors shadow-lg shadow-accent/20"
            >
              Deposit funds
            </button>
            <button
              onClick={onTrade}
              className="px-4 py-2.5 rounded-xl bg-bg-raised border border-border hover:bg-bg-hover text-sm font-medium transition-colors"
            >
              Start trade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  tint,
}: {
  label: string;
  value: string;
  sub: string;
  tint: "accent" | "gold" | "red" | "default";
}) {
  const tintCls =
    tint === "accent"
      ? "text-accent"
      : tint === "gold"
        ? "text-gold"
        : tint === "red"
          ? "text-red-400"
          : "text-gray-100";
  return (
    <div className="p-4 rounded-xl bg-bg-card border border-border">
      <div className="text-xs text-gray-500 uppercase tracking-wider">
        {label}
      </div>
      <div className={`mt-2 text-xl font-semibold ${tintCls}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-0.5">{sub}</div>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  icon,
  accent,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`group relative rounded-xl border px-4 py-4 text-left transition-all hover:-translate-y-0.5 ${
        accent
          ? "bg-accent/10 border-accent/30 hover:bg-accent/15 hover:border-accent/50"
          : "bg-bg-card border-border hover:bg-bg-hover hover:border-border-strong"
      }`}
    >
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
          accent ? "bg-accent/20 text-accent" : "bg-bg-raised text-gray-300"
        }`}
      >
        {icon}
      </div>
      <div className="font-medium text-sm">{label}</div>
    </button>
  );
}

function SecondaryAction({
  label,
  sub,
  icon,
  href,
}: {
  label: string;
  sub: string;
  icon: React.ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group relative rounded-xl border border-border bg-bg-card px-4 py-4 text-left transition-all hover:-translate-y-0.5 hover:bg-bg-hover hover:border-border-strong block"
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3 bg-bg-raised text-gray-300 group-hover:text-accent transition-colors">
        {icon}
      </div>
      <div className="font-medium text-sm">{label}</div>
      <div className="text-[11px] text-gray-500 mt-0.5 leading-snug">{sub}</div>
    </Link>
  );
}

function ReferCard() {
  const { show } = useToast();
  const code = "FFT-8K4M29";

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      show("Referral code copied to clipboard", "success");
    } catch {
      show("Unable to copy — please copy manually", "error");
    }
  }

  async function share() {
    const shareData = {
      title: "Join me on Tradestokes",
      text: `Use my code ${code} to get $10 when you fund your first trade.`,
      url: typeof window !== "undefined" ? window.location.origin : "",
    };
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user cancelled — fall through
      }
    }
    copy();
  }

  return (
    <div className="gradient-border rounded-2xl bg-bg-card p-5 relative overflow-hidden">
      <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-br from-gold/30 to-transparent blur-2xl pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] uppercase tracking-wider text-gold font-semibold">
            Refer & earn
          </div>
        </div>
        <div className="text-lg font-semibold leading-snug">
          Invite a friend,
          <br />
          earn $10 each.
        </div>
        <div className="text-xs text-gray-400 mt-2 leading-relaxed">
          When they fund their first trade, you both get a bonus credit.
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={copy}
            className="flex-1 font-mono text-xs tracking-widest text-gray-200 bg-bg-raised rounded-lg border border-border px-3 py-2 text-left hover:border-accent/40 transition-colors"
          >
            {code}
          </button>
          <button
            onClick={share}
            className="px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white transition-colors"
          >
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
