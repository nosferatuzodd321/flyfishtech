"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import type { CoinPrice } from "@/lib/prices";

export default function PriceTicker() {
  const [prices, setPrices] = useState<CoinPrice[]>([]);
  const [source, setSource] = useState<"live" | "fallback" | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch("/api/prices");
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setPrices(data.prices);
        setSource(data.source);
      } catch {}
    }
    load();
    const i = setInterval(load, 60000);
    return () => {
      mounted = false;
      clearInterval(i);
    };
  }, []);

  if (prices.length === 0) return null;
  const doubled = [...prices, ...prices];

  return (
    <div className="border-b border-border bg-bg-card/60 overflow-hidden">
      <div className="relative">
        <div className="ticker-track flex gap-8 py-2.5 whitespace-nowrap">
          {doubled.map((p, idx) => (
            <TickerItem key={`${p.symbol}-${idx}`} price={p} />
          ))}
        </div>
        {source === "fallback" && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 bg-bg px-2 py-0.5 rounded border border-border">
            cached
          </div>
        )}
      </div>
      <style>{`
        .ticker-track {
          animation: ticker 45s linear infinite;
        }
        .ticker-track:hover {
          animation-play-state: paused;
        }
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}

function TickerItem({ price }: { price: CoinPrice }) {
  const up = (price.change24h ?? 0) >= 0;
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        className="w-4 h-4 rounded-full text-[8px] flex items-center justify-center text-white font-bold"
        style={{ background: price.tint }}
      >
        {price.symbol[0]}
      </span>
      <span className="font-semibold text-gray-200">{price.symbol}</span>
      <span className="text-gray-400 font-mono">
        {price.price != null ? formatPrice(price.price) : "—"}
      </span>
      {price.change24h != null && (
        <span
          className={`font-medium ${up ? "text-accent" : "text-red-400"}`}
        >
          {up ? "▲" : "▼"} {Math.abs(price.change24h).toFixed(2)}%
        </span>
      )}
    </span>
  );
}
