"use client";

import { useState } from "react";
import { Trade } from "./UserDashboard";
import {
  formatDate,
  formatDuration,
  formatPrice,
  formatUsd,
} from "@/lib/format";

export default function TradesTabs({
  trades,
  loading,
}: {
  trades: Trade[];
  loading: boolean;
}) {
  const [tab, setTab] = useState<"active" | "closed">("active");

  const active = trades.filter((t) => t.status === "ongoing");
  const closed = trades.filter((t) => t.status === "closed");

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="flex items-center gap-1 p-2 border-b border-border">
        <Tab
          active={tab === "active"}
          onClick={() => setTab("active")}
          label="Active Trades"
          count={active.length}
        />
        <Tab
          active={tab === "closed"}
          onClick={() => setTab("closed")}
          label="Closed Trades"
          count={closed.length}
        />
      </div>

      {loading ? (
        <div className="p-10 text-center text-gray-500 text-sm">Loading…</div>
      ) : tab === "active" ? (
        <ActiveTable trades={active} />
      ) : (
        <ClosedTable trades={closed} />
      )}
    </div>
  );
}

function Tab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? "bg-bg-raised text-gray-100"
          : "text-gray-400 hover:text-gray-200"
      }`}
    >
      {label}
      <span
        className={`ml-2 text-[11px] px-1.5 py-0.5 rounded ${
          active ? "bg-accent/20 text-accent" : "bg-bg-raised text-gray-500"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="p-10 text-center text-sm text-gray-500">{text}</div>
  );
}

// ── Active trades ─────────────────────────────────────────────────────────────

function ActiveTable({ trades }: { trades: Trade[] }) {
  if (trades.length === 0)
    return (
      <Empty text="No active trades. Start one from the Trade button above." />
    );
  return (
    <>
      {/* Mobile card list */}
      <ul className="sm:hidden divide-y divide-border/60">
        {trades.map((t) => (
          <li key={t.id} className="px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <CoinBadge coin={t.coin} />
              <StatusPill status="ongoing" />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SidePill side={t.side} />
              <span className="text-sm font-semibold">{formatUsd(t.amount)}</span>
              {t.leverage && t.leverage > 1 && (
                <span className="text-xs text-gray-400 font-mono bg-bg-raised border border-border px-1.5 py-0.5 rounded">
                  {t.leverage}×
                </span>
              )}
            </div>
            <div className="mt-1.5 text-xs text-gray-500">
              Opened {formatDate(t.started_at)}
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
              <th className="px-5 py-3 font-medium">Coin</th>
              <th className="px-5 py-3 font-medium">Side</th>
              <th className="px-5 py-3 font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Lev.</th>
              <th className="px-5 py-3 font-medium">Opened</th>
              <th className="px-5 py-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => (
              <tr
                key={t.id}
                className="border-b border-border/60 last:border-0 hover:bg-bg-hover/50 transition-colors"
              >
                <td className="px-5 py-4">
                  <CoinBadge coin={t.coin} />
                </td>
                <td className="px-5 py-4">
                  <SidePill side={t.side} />
                </td>
                <td className="px-5 py-4 font-medium">{formatUsd(t.amount)}</td>
                <td className="px-5 py-4 text-gray-300 font-mono">
                  {t.leverage ? `${t.leverage}×` : "—"}
                </td>
                <td className="px-5 py-4 text-gray-400">
                  {formatDate(t.started_at)}
                </td>
                <td className="px-5 py-4 text-right">
                  <StatusPill status="ongoing" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ── Closed trades ─────────────────────────────────────────────────────────────

function ClosedTable({ trades }: { trades: Trade[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  if (trades.length === 0) return <Empty text="No closed trades yet." />;

  return (
    <>
      {/* Mobile card list */}
      <ul className="sm:hidden divide-y divide-border/60">
        {trades.map((t) => {
          const profit = (t.payout ?? 0) - t.amount;
          const mult = t.multiplier ?? 1;
          const pctChange = (mult - 1) * 100;
          const win = profit > 0;
          const loss = profit < 0;
          const expanded = expandedId === t.id;

          return (
            <li key={t.id}>
              <button
                onClick={() => setExpandedId(expanded ? null : t.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors ${
                  expanded ? "bg-bg-hover/40" : "hover:bg-bg-hover/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <CoinBadge coin={t.coin} />
                  <span
                    className={`text-sm font-semibold ${
                      win ? "text-accent" : loss ? "text-red-400" : "text-gray-300"
                    }`}
                  >
                    {profit >= 0 ? "+" : ""}
                    {formatUsd(profit)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <SidePill side={t.side} />
                  <span className="text-xs text-gray-400">
                    {formatUsd(t.amount)} invested
                  </span>
                  <span
                    className={`text-xs font-mono px-1.5 py-0.5 rounded border ${
                      win
                        ? "bg-accent/15 text-accent border-accent/30"
                        : loss
                          ? "bg-red-500/10 text-red-400 border-red-500/30"
                          : "bg-bg-raised text-gray-400 border-border"
                    }`}
                  >
                    {pctChange >= 0 ? "+" : ""}
                    {pctChange.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
                  <span>Opened {formatDate(t.started_at)}</span>
                  <span>Closed {t.closed_at ? formatDate(t.closed_at) : "—"}</span>
                </div>
              </button>

              {expanded && (
                <div className="px-4 pb-4 bg-bg-raised/30">
                  <ClosedDetail trade={t} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
              <th className="px-5 py-3 font-medium">Coin</th>
              <th className="px-5 py-3 font-medium">Side</th>
              <th className="px-5 py-3 font-medium">Invested</th>
              <th className="px-5 py-3 font-medium">Return</th>
              <th className="px-5 py-3 font-medium">P&amp;L</th>
              <th className="px-5 py-3 font-medium">Opened</th>
              <th className="px-5 py-3 font-medium">Closed</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => {
              const profit = (t.payout ?? 0) - t.amount;
              const mult = t.multiplier ?? 1;
              const pctChange = (mult - 1) * 100;
              const win = profit > 0;
              const loss = profit < 0;
              const expanded = expandedId === t.id;
              return (
                <FragmentRow key={t.id}>
                  <tr
                    onClick={() => setExpandedId(expanded ? null : t.id)}
                    className={`border-b border-border/60 cursor-pointer transition-colors ${
                      expanded ? "bg-bg-hover/40" : "hover:bg-bg-hover/50"
                    }`}
                  >
                    <td className="px-5 py-4">
                      <CoinBadge coin={t.coin} />
                    </td>
                    <td className="px-5 py-4">
                      <SidePill side={t.side} />
                    </td>
                    <td className="px-5 py-4 text-gray-300">
                      {formatUsd(t.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold font-mono ${
                          win
                            ? "bg-accent/15 text-accent border border-accent/30"
                            : loss
                              ? "bg-red-500/10 text-red-400 border border-red-500/30"
                              : "bg-bg-raised text-gray-400 border border-border"
                        }`}
                      >
                        {pctChange >= 0 ? "+" : ""}
                        {pctChange.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium">{formatUsd(t.payout ?? 0)}</div>
                      <div
                        className={`text-xs ${
                          profit >= 0 ? "text-accent" : "text-red-400"
                        }`}
                      >
                        {profit >= 0 ? "+" : ""}
                        {formatUsd(profit)}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      {formatDate(t.started_at)}
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      {t.closed_at ? formatDate(t.closed_at) : "—"}
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                      >
                        <path
                          d="M6 9l6 6 6-6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </td>
                  </tr>
                  {expanded && (
                    <tr className="border-b border-border/60 bg-bg-raised/40">
                      <td colSpan={8} className="px-5 py-4">
                        <ClosedDetail trade={t} />
                      </td>
                    </tr>
                  )}
                </FragmentRow>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function ClosedDetail({ trade }: { trade: Trade }) {
  const profit = (trade.payout ?? 0) - trade.amount;
  const mult = trade.multiplier ?? 1;
  const returnPct = (mult - 1) * 100;
  const duration =
    trade.closed_at && trade.started_at
      ? formatDuration(
          new Date(toIso(trade.closed_at)).getTime() -
            new Date(toIso(trade.started_at)).getTime(),
        )
      : "—";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <DetailCell label="P&L">
        <span className={profit >= 0 ? "text-accent" : "text-red-400"}>
          {profit >= 0 ? "+" : ""}
          {formatUsd(profit)}
        </span>
      </DetailCell>
      <DetailCell label="Return">
        <span className={returnPct >= 0 ? "text-accent" : "text-red-400"}>
          {returnPct >= 0 ? "+" : ""}
          {returnPct.toFixed(2)}%
        </span>
      </DetailCell>
      <DetailCell label="Duration">{duration}</DetailCell>
      <DetailCell label="Side">
        <SidePill side={trade.side} />
      </DetailCell>
      <DetailCell label="Leverage">
        <span className="font-mono">
          {trade.leverage ? `${trade.leverage}×` : "1×"}
        </span>
      </DetailCell>
      <DetailCell label="Entry price">
        <span className="font-mono">
          {trade.entry_price ? formatPrice(trade.entry_price) : "—"}
        </span>
      </DetailCell>
      <DetailCell label="Exit price">
        <span className="font-mono">
          {trade.exit_price ? formatPrice(trade.exit_price) : "—"}
        </span>
      </DetailCell>
      <DetailCell label="Opened">{formatDate(trade.started_at)}</DetailCell>
      <DetailCell label="Closed">
        {trade.closed_at ? formatDate(trade.closed_at) : "—"}
      </DetailCell>
      <DetailCell label="Trade ID">
        <span className="font-mono text-gray-400">#{trade.id}</span>
      </DetailCell>
    </div>
  );
}

function DetailCell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-bg-card border border-border px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-gray-500">
        {label}
      </div>
      <div className="text-sm font-medium mt-0.5">{children}</div>
    </div>
  );
}

function toIso(s: string): string {
  return s.includes("Z") ? s : s.replace(" ", "T") + "Z";
}

function CoinBadge({ coin }: { coin: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded-full bg-bg-raised border border-border flex items-center justify-center text-[10px] font-semibold text-accent shrink-0">
        {coin}
      </div>
      <span className="font-medium">{coin}</span>
    </div>
  );
}

function SidePill({ side }: { side: "long" | "short" | null }) {
  if (!side) {
    return <span className="text-xs text-gray-500">—</span>;
  }
  const long = side === "long";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
        long
          ? "bg-accent/15 text-accent border border-accent/30"
          : "bg-red-500/10 text-red-400 border border-red-500/30"
      }`}
    >
      {long ? "Long" : "Short"}
    </span>
  );
}

function StatusPill({ status }: { status: "ongoing" | "closed" }) {
  if (status === "ongoing") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-accent/15 text-accent text-xs font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
        Ongoing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-bg-raised text-gray-400 text-xs font-medium">
      Closed
    </span>
  );
}
