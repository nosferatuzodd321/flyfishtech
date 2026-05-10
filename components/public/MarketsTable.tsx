"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Sparkline from "./Sparkline";
import { formatCompact, formatPrice } from "@/lib/format";
import type { CoinPrice } from "@/lib/prices";

export default function MarketsTable({
  initialPrices,
  initialSource,
}: {
  initialPrices: CoinPrice[];
  initialSource: "live" | "fallback";
}) {
  const [prices, setPrices] = useState<CoinPrice[]>(initialPrices);
  const [source, setSource] = useState<"live" | "fallback">(initialSource);
  const [updated, setUpdated] = useState<Date>(new Date());
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/prices", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setPrices(d.prices);
        setSource(d.source);
        setUpdated(new Date());
      }
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    const i = setInterval(refresh, 60000);
    return () => clearInterval(i);
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-1.5 h-1.5 rounded-full ${source === "live" ? "bg-accent animate-pulse" : "bg-gold"}`}
            />
            {source === "live" ? "Live prices" : "Showing cached data"}
          </span>
          <span className="text-gray-600">·</span>
          <span>Updated {updated.toLocaleTimeString()}</span>
        </div>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="text-xs px-3 py-1.5 rounded-lg bg-bg-card border border-border hover:bg-bg-hover disabled:opacity-50 flex items-center gap-1.5"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
          >
            <path
              d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 9-9 9 9 0 0 1 7 3.3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M21 4v5h-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Refresh
        </button>
      </div>

      <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                <th className="px-5 py-3 font-medium w-8">#</th>
                <th className="px-5 py-3 font-medium">Asset</th>
                <th className="px-5 py-3 font-medium text-right">Price</th>
                <th className="px-5 py-3 font-medium text-right">24h</th>
                <th className="px-5 py-3 font-medium text-right">24h High</th>
                <th className="px-5 py-3 font-medium text-right">Market Cap</th>
                <th className="px-5 py-3 font-medium text-right">Volume (24h)</th>
                <th className="px-5 py-3 font-medium">Last 7d</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {prices.map((p, i) => {
                const up = (p.change24h ?? 0) >= 0;
                return (
                  <tr
                    key={p.symbol}
                    className="border-b border-border/60 last:border-0 hover:bg-bg-hover/50 transition-colors"
                  >
                    <td className="px-5 py-4 text-gray-500">{i + 1}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                          style={{ background: p.tint }}
                        >
                          {p.symbol[0]}
                        </div>
                        <div>
                          <div className="font-semibold">{p.name}</div>
                          <div className="text-xs text-gray-500">
                            {p.symbol}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-semibold">
                      {p.price != null ? formatPrice(p.price) : "—"}
                    </td>
                    <td
                      className={`px-5 py-4 text-right font-medium ${up ? "text-accent" : "text-red-400"}`}
                    >
                      {p.change24h != null ? (
                        <>
                          {up ? "▲" : "▼"} {Math.abs(p.change24h).toFixed(2)}%
                        </>
                      ) : (
                        <span className="text-gray-500">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right text-gray-400 font-mono">
                      {p.high24h != null ? formatPrice(p.high24h) : "—"}
                    </td>
                    <td className="px-5 py-4 text-right text-gray-400 font-mono">
                      {p.marketCap != null
                        ? `$${formatCompact(p.marketCap)}`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 text-right text-gray-400 font-mono">
                      {p.volume24h != null
                        ? `$${formatCompact(p.volume24h)}`
                        : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <Sparkline
                        points={p.sparkline}
                        up={up}
                        width={120}
                        height={36}
                      />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href="/home"
                        className="text-xs px-3 py-1.5 rounded-lg bg-accent/15 text-accent hover:bg-accent/25 font-medium"
                      >
                        Trade
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-500">
        Data provided by CoinGecko. Prices update every 60 seconds.
      </p>
    </div>
  );
}
