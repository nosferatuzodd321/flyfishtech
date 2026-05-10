"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Sparkline from "./public/Sparkline";
import { formatPrice } from "@/lib/format";
import type { CoinPrice } from "@/lib/prices";

export default function LivePricesPanel() {
  const [prices, setPrices] = useState<CoinPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<"live" | "fallback" | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch("/api/prices");
        if (!res.ok) return;
        const d = await res.json();
        if (!mounted) return;
        setPrices(d.prices);
        setSource(d.source);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    const i = setInterval(load, 60000);
    return () => {
      mounted = false;
      clearInterval(i);
    };
  }, []);

  return (
    <aside className="gradient-border rounded-2xl bg-bg-card overflow-hidden h-fit">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <div>
          <div className="font-medium text-sm">Live Markets</div>
          <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${source === "fallback" ? "bg-gold" : "bg-accent animate-pulse"}`}
            />
            {source === "fallback" ? "Cached" : "Live"}
          </div>
        </div>
        <Link href="/markets" className="text-xs text-accent hover:underline">
          View all
        </Link>
      </div>
      <div className="divide-y divide-border/60">
        {loading && prices.length === 0
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="p-4 flex items-center justify-between animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-bg-raised" />
                  <div>
                    <div className="h-3 w-16 bg-bg-raised rounded" />
                    <div className="h-2 w-20 bg-bg-raised rounded mt-2" />
                  </div>
                </div>
                <div className="w-20 h-8 bg-bg-raised rounded" />
              </div>
            ))
          : prices.map((p) => {
              const up = (p.change24h ?? 0) >= 0;
              return (
                <div
                  key={p.symbol}
                  className="p-3.5 flex items-center gap-3 hover:bg-bg-hover/40 transition-colors"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                    style={{ background: p.tint }}
                  >
                    {p.symbol[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold">{p.symbol}</div>
                    <div className="text-[11px] text-gray-500 truncate">
                      {p.name}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Sparkline points={p.sparkline} up={up} width={70} height={26} />
                  </div>
                  <div className="text-right shrink-0 min-w-[78px]">
                    <div className="text-sm font-mono font-semibold">
                      {p.price != null ? formatPrice(p.price) : "—"}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${
                        up ? "text-accent" : "text-red-400"
                      }`}
                    >
                      {p.change24h != null
                        ? `${up ? "+" : ""}${p.change24h.toFixed(2)}%`
                        : "—"}
                    </div>
                  </div>
                </div>
              );
            })}
      </div>
    </aside>
  );
}
