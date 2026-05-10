"use client";

import { useEffect, useRef, useState } from "react";

type Fill = {
  id: number;
  side: "buy" | "sell";
  price: number;
  size: number;
  time: string;
};

function fmtTime(d: Date) {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export default function RecentTrades({
  basePrice,
  symbol,
}: {
  basePrice: number;
  symbol: string;
}) {
  const [fills, setFills] = useState<Fill[]>([]);
  const nextId = useRef(1);

  // Seed 14 rows on mount/symbol change
  useEffect(() => {
    nextId.current = 1;
    if (!basePrice) {
      setFills([]);
      return;
    }
    const seeded: Fill[] = [];
    for (let i = 0; i < 14; i++) {
      const side: "buy" | "sell" = Math.random() > 0.5 ? "buy" : "sell";
      const wiggle = (Math.random() - 0.5) * 0.001 * basePrice;
      const now = new Date(Date.now() - i * (1500 + Math.random() * 2500));
      seeded.push({
        id: nextId.current++,
        side,
        price: basePrice + wiggle,
        size: +(0.01 + Math.random() * 2.5).toFixed(4),
        time: fmtTime(now),
      });
    }
    setFills(seeded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol]);

  // Push a new fill every ~1.6s
  useEffect(() => {
    if (!basePrice) return;
    const id = setInterval(() => {
      const side: "buy" | "sell" = Math.random() > 0.5 ? "buy" : "sell";
      const wiggle = (Math.random() - 0.5) * 0.001 * basePrice;
      const f: Fill = {
        id: nextId.current++,
        side,
        price: basePrice + wiggle,
        size: +(0.005 + Math.random() * 2.2).toFixed(4),
        time: fmtTime(new Date()),
      };
      setFills((list) => [f, ...list].slice(0, 40));
    }, 1600);
    return () => clearInterval(id);
  }, [basePrice]);

  if (!fills.length) {
    return (
      <div className="p-6 text-center text-xs text-gray-500">Waiting for trades...</div>
    );
  }

  return (
    <div className="text-[11px] font-mono">
      <div className="grid grid-cols-3 gap-2 px-3 py-1.5 text-[10px] uppercase tracking-wider text-gray-500 border-b border-border/60">
        <span>Price</span>
        <span className="text-right">Size</span>
        <span className="text-right">Time</span>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {fills.map((f) => (
          <div
            key={f.id}
            className="grid grid-cols-3 gap-2 px-3 py-1 border-b border-border/30 last:border-0 animate-slide-up"
          >
            <span
              className={`tabular-nums ${f.side === "buy" ? "text-accent" : "text-red-400"}`}
            >
              {f.price >= 100
                ? f.price.toFixed(2)
                : f.price >= 1
                  ? f.price.toFixed(3)
                  : f.price.toFixed(5)}
            </span>
            <span className="text-right text-gray-200 tabular-nums">
              {f.size.toFixed(4)}
            </span>
            <span className="text-right text-gray-500">{f.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
