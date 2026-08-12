"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "../Toast";
import { formatDate, formatUsd, formatDuration, elapsedSince } from "@/lib/format";

type ActiveTrade = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  coin: string;
  amount: number;
  side: "long" | "short" | null;
  leverage: number | null;
  entry_price: number | null;
  started_at: string;
};

export default function TradesTab() {
  const { show } = useToast();
  const [trades, setTrades] = useState<ActiveTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [pct, setPct] = useState("150");
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState("");

  const initialLoad = useRef(true);
  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/trades");
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.trades)) setTrades(d.trades);
      }
    } catch {
      // Transient error during polling — keep showing the last good list.
    } finally {
      // Only the very first load toggles the full-panel spinner; polls refresh
      // the table in place so it doesn't blink back to "Loading..." every 15s.
      if (initialLoad.current) {
        setLoading(false);
        initialLoad.current = false;
      }
    }
  }, []);

  useEffect(() => {
    load();
    // Soft poll so a new trade or one closed elsewhere shows up.
    const i = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      load();
    }, 15000);
    return () => clearInterval(i);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return trades;
    return trades.filter(
      (t) =>
        t.user_name.toLowerCase().includes(q) ||
        t.user_email.toLowerCase().includes(q) ||
        t.coin.toLowerCase().includes(q),
    );
  }, [trades, query]);

  const totalAmount = useMemo(
    () =>
      [...selected]
        .map((id) => trades.find((t) => t.id === id)?.amount ?? 0)
        .reduce((a, b) => a + b, 0),
    [selected, trades],
  );

  const mult = Number(pct) / 100;
  const projectedPayout = totalAmount * mult;
  const projectedPnl = projectedPayout - totalAmount;
  const validMult = Number.isFinite(mult) && mult >= 0;

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((t) => t.id)));
    }
  }

  function toggleOne(id: number) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function closeSelected() {
    if (selected.size === 0) {
      show("Select at least one trade.", "error");
      return;
    }
    if (!validMult) {
      show("Enter a valid percentage (e.g. 150 = 1.5x payout).", "error");
      return;
    }
    const ok = confirm(
      `Close ${selected.size} trade${selected.size === 1 ? "" : "s"} at ${pct}% (${mult.toFixed(2)}x)?\n\n` +
        `Total stake: ${formatUsd(totalAmount)}\n` +
        `Payout per multiplier: ${formatUsd(projectedPayout)}\n` +
        `P/L credited: ${projectedPnl >= 0 ? "+" : ""}${formatUsd(projectedPnl)}`,
    );
    if (!ok) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/trades/batch-close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tradeIds: [...selected],
          multiplier: mult,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(d.error || "Batch close failed", "error");
        return;
      }
      const closedCount = d.closed?.length ?? 0;
      const skippedCount = d.skipped?.length ?? 0;
      show(
        `Closed ${closedCount} trade${closedCount === 1 ? "" : "s"}${skippedCount > 0 ? ` · skipped ${skippedCount}` : ""}.`,
        "success",
      );
      setSelected(new Set());
      load();
    } catch {
      show("Network error.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="gradient-border rounded-2xl bg-bg-card p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <div className="text-sm font-medium mb-1">Batch close</div>
            <div className="text-[11px] text-gray-500">
              Set the close % for every selected trade. 100% = break-even, 150% =
              1.5× payout, 0% = full loss.
            </div>
          </div>
          <div className="flex items-end gap-2">
            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">
                Close percentage
              </span>
              <div className="relative">
                <input
                  type="text"
                  value={pct}
                  onChange={(e) => setPct(e.target.value.replace(/[^\d.]/g, ""))}
                  className="w-32 bg-bg-raised border border-border rounded-lg px-3 py-2 pr-7 text-sm font-mono focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                  %
                </span>
              </div>
            </label>
            <button
              type="button"
              onClick={closeSelected}
              disabled={submitting || selected.size === 0 || !validMult}
              className="bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg px-4 py-2 text-sm"
            >
              {submitting
                ? "Closing..."
                : `Close ${selected.size} trade${selected.size === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>

        {selected.size > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <Stat label="Total stake" value={formatUsd(totalAmount)} />
            <Stat label="Projected payout" value={formatUsd(projectedPayout)} />
            <Stat
              label="P/L credited"
              value={`${projectedPnl >= 0 ? "+" : ""}${formatUsd(projectedPnl)}`}
              tone={projectedPnl >= 0 ? "accent" : "red"}
            />
          </div>
        )}
      </div>

      <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="font-medium">Active trades</div>
            <div className="text-xs text-gray-500 mt-0.5">
              {trades.length} open{trades.length === 1 ? "" : ""}
              {query ? " · filtered" : ""}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by user or coin..."
              className="bg-bg-raised border border-border rounded-lg px-3 py-1.5 text-xs placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent w-56"
            />
            <button
              onClick={load}
              className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500 text-sm">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-sm">
            {trades.length === 0
              ? "No active trades."
              : `No trades match "${query}".`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                  <th className="px-4 py-3 font-medium w-8">
                    <input
                      type="checkbox"
                      checked={
                        filtered.length > 0 && selected.size === filtered.length
                      }
                      onChange={toggleAll}
                      className="accent-accent"
                      aria-label="Select all"
                    />
                  </th>
                  <th className="px-3 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Coin</th>
                  <th className="px-3 py-3 font-medium">Side</th>
                  <th className="px-3 py-3 font-medium text-right">Stake</th>
                  <th className="px-3 py-3 font-medium text-right">Lev</th>
                  <th className="px-3 py-3 font-medium">Open</th>
                  <th className="px-3 py-3 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const isSel = selected.has(t.id);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => toggleOne(t.id)}
                      className={`border-b border-border/60 last:border-0 cursor-pointer transition-colors ${
                        isSel ? "bg-accent/10" : "hover:bg-bg-hover/60"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() => toggleOne(t.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="accent-accent"
                          aria-label={`Select trade ${t.id}`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{t.user_name}</div>
                        <div className="text-[11px] text-gray-500 truncate max-w-[180px]">
                          {t.user_email}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono">{t.coin}</td>
                      <td className="px-3 py-3">
                        {t.side ? (
                          <span
                            className={`text-[10px] uppercase font-semibold tracking-wider ${
                              t.side === "long"
                                ? "text-accent"
                                : "text-red-400"
                            }`}
                          >
                            {t.side}
                          </span>
                        ) : (
                          <span className="text-gray-600">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono">
                        {formatUsd(t.amount)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-gray-400">
                        {t.leverage ? `${t.leverage}x` : "—"}
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-500">
                        {formatDate(t.started_at)}
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-gray-500">
                        {formatDuration(elapsedSince(t.started_at))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "accent" | "red";
}) {
  return (
    <div className="rounded-lg bg-bg-raised border border-border px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-gray-500">
        {label}
      </div>
      <div
        className={`text-sm font-semibold font-mono ${
          tone === "accent"
            ? "text-accent"
            : tone === "red"
              ? "text-red-400"
              : "text-gray-100"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
