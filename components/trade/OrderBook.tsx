"use client";

import { useEffect, useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";

type Row = { price: number; size: number; total: number };

function generateSide(
  basePrice: number,
  side: "bid" | "ask",
  rows: number,
): Row[] {
  if (!basePrice) return [];
  const spreadStart = basePrice * 0.0005; // 5 bps
  const tickStep = basePrice * 0.0004;
  const out: Row[] = [];
  let cumulative = 0;
  for (let i = 0; i < rows; i++) {
    const p =
      side === "bid"
        ? basePrice - spreadStart - i * tickStep
        : basePrice + spreadStart + i * tickStep;
    // Bigger sizes further out, smaller near the top
    const size = 0.1 + Math.random() * (2 + i * 0.35);
    cumulative += size;
    out.push({
      price: p,
      size,
      total: cumulative,
    });
  }
  return out;
}

export default function OrderBook({ basePrice }: { basePrice: number }) {
  const rowsCount = 11;
  const [tick, setTick] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);

  // Regenerate every 2s to feel alive. Using tick as a key into useMemo.
  useEffect(() => {
    let flashTimer: ReturnType<typeof setTimeout>;
    const id = setInterval(() => {
      setTick((t) => t + 1);
      setFlash(Math.floor(Math.random() * rowsCount * 2));
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => setFlash(null), 180);
    }, 2000);
    return () => {
      clearInterval(id);
      clearTimeout(flashTimer);
    };
  }, []);

  const asks = useMemo(
    () => generateSide(basePrice, "ask", rowsCount).reverse(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [basePrice, tick],
  );
  const bids = useMemo(
    () => generateSide(basePrice, "bid", rowsCount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [basePrice, tick],
  );

  const maxTotal = Math.max(
    ...asks.map((r) => r.total),
    ...bids.map((r) => r.total),
    1,
  );

  if (!basePrice) {
    return (
      <div className="p-6 text-center text-xs text-gray-500">Loading...</div>
    );
  }

  const spread = (asks[asks.length - 1]?.price ?? basePrice) - (bids[0]?.price ?? basePrice);
  const spreadPct = basePrice > 0 ? (spread / basePrice) * 100 : 0;

  return (
    <div className="text-[11px] font-mono">
      <div className="grid grid-cols-3 gap-2 px-3 py-1.5 text-[10px] uppercase tracking-wider text-gray-500 border-b border-border/60">
        <span>Price</span>
        <span className="text-right">Size</span>
        <span className="text-right">Total</span>
      </div>

      {/* Asks */}
      <div>
        {asks.map((r, i) => (
          <Row
            key={`a-${i}`}
            row={r}
            side="ask"
            maxTotal={maxTotal}
            highlight={flash === i}
          />
        ))}
      </div>

      {/* Mid */}
      <div className="flex items-center justify-between px-3 py-2 bg-bg-raised/60 border-y border-border/60">
        <span className="text-sm font-semibold tabular-nums text-gray-100">
          {formatPrice(basePrice)}
        </span>
        <span className="text-[10px] text-gray-500">
          Spread {spread.toFixed(basePrice >= 1 ? 2 : 4)} ({spreadPct.toFixed(3)}%)
        </span>
      </div>

      {/* Bids */}
      <div>
        {bids.map((r, i) => (
          <Row
            key={`b-${i}`}
            row={r}
            side="bid"
            maxTotal={maxTotal}
            highlight={flash === rowsCount + i}
          />
        ))}
      </div>
    </div>
  );
}

function Row({
  row,
  side,
  maxTotal,
  highlight,
}: {
  row: Row;
  side: "ask" | "bid";
  maxTotal: number;
  highlight: boolean;
}) {
  const pct = (row.total / maxTotal) * 100;
  const color = side === "ask" ? "rgba(248,113,113,0.12)" : "rgba(20,184,166,0.12)";
  const textColor = side === "ask" ? "text-red-400" : "text-accent";
  return (
    <div
      className={`relative grid grid-cols-3 gap-2 px-3 py-1 transition-colors ${
        highlight ? "bg-bg-hover" : ""
      }`}
    >
      <div
        className="absolute inset-y-0 right-0 pointer-events-none"
        style={{
          width: `${pct}%`,
          background: color,
        }}
      />
      <span className={`relative ${textColor} tabular-nums`}>
        {row.price >= 100
          ? row.price.toFixed(2)
          : row.price >= 1
            ? row.price.toFixed(3)
            : row.price.toFixed(5)}
      </span>
      <span className="relative text-right text-gray-200 tabular-nums">
        {row.size.toFixed(4)}
      </span>
      <span className="relative text-right text-gray-400 tabular-nums">
        {row.total.toFixed(3)}
      </span>
    </div>
  );
}
