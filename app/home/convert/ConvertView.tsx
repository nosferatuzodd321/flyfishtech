"use client";

import { useMemo, useState } from "react";
import { useToast } from "@/components/Toast";
import MiniChart from "@/components/feature/MiniChart";

type Coin = {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
};

const COINS: Coin[] = [
  { symbol: "BTC", name: "Bitcoin", price: 94120.42, change24h: 1.8 },
  { symbol: "ETH", name: "Ethereum", price: 3280.55, change24h: 2.4 },
  { symbol: "SOL", name: "Solana", price: 198.12, change24h: 3.1 },
  { symbol: "USDT", name: "Tether", price: 1.0, change24h: 0.0 },
  { symbol: "XRP", name: "XRP", price: 2.34, change24h: -0.8 },
  { symbol: "BNB", name: "BNB", price: 690.4, change24h: 0.7 },
];

export default function ConvertView() {
  const { show } = useToast();
  const [fromSym, setFromSym] = useState("BTC");
  const [toSym, setToSym] = useState("ETH");
  const [amount, setAmount] = useState("0.05");

  const from = COINS.find((c) => c.symbol === fromSym)!;
  const to = COINS.find((c) => c.symbol === toSym)!;

  const out = useMemo(() => {
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0) return 0;
    return (a * from.price) / to.price;
  }, [amount, from, to]);

  function flip() {
    setFromSym(toSym);
    setToSym(fromSym);
  }

  function submit() {
    show(
      `Conversion preview: ${amount} ${fromSym} → ${out.toFixed(6)} ${toSym}. Live conversion will be available soon.`,
      "success",
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="space-y-6">
        <div className="gradient-border rounded-2xl bg-bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-medium">Swap</div>
            <div className="text-[11px] text-gray-500">
              Rate refreshes every 10s
            </div>
          </div>

          <SwapField
            label="You pay"
            coin={from}
            coins={COINS}
            onCoinChange={setFromSym}
            value={amount}
            onValueChange={setAmount}
          />

          <div className="flex justify-center my-2">
            <button
              type="button"
              onClick={flip}
              className="w-9 h-9 rounded-lg border border-border bg-bg-raised hover:bg-bg-hover flex items-center justify-center text-gray-400 hover:text-accent transition-colors"
              aria-label="Flip"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path
                  d="M7 7h10l-3-3M17 17H7l3 3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <SwapField
            label="You receive"
            coin={to}
            coins={COINS}
            onCoinChange={setToSym}
            value={out > 0 ? out.toFixed(6) : ""}
            readOnly
          />

          <div className="mt-4 rounded-lg bg-bg-raised border border-border p-3 text-xs text-gray-400 flex items-center justify-between">
            <span>
              1 {fromSym} ≈ {(from.price / to.price).toFixed(6)} {toSym}
            </span>
            <span className="text-gray-500">Fee 0.10%</span>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={out <= 0}
            className="mt-5 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium rounded-lg py-3"
          >
            Preview conversion
          </button>
        </div>

        <div className="gradient-border rounded-2xl bg-bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-sm font-medium">
                {fromSym}/{toSym} · 24h
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Synthetic preview chart
              </div>
            </div>
            <div className="text-xs px-2 py-0.5 rounded bg-accent/15 text-accent">
              {from.change24h >= 0 ? "+" : ""}
              {from.change24h.toFixed(2)}%
            </div>
          </div>
          <MiniChart seed={from.symbol.charCodeAt(0)} positive={from.change24h >= 0} />
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-bg-card border border-border p-5">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
            Live prices
          </div>
          <div className="space-y-2.5">
            {COINS.map((c) => (
              <div
                key={c.symbol}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{c.symbol}</span>
                  <span className="text-[11px] text-gray-500">{c.name}</span>
                </div>
                <div className="text-right">
                  <div className="font-mono">${c.price.toLocaleString()}</div>
                  <div
                    className={`text-[11px] ${
                      c.change24h >= 0 ? "text-accent" : "text-red-400"
                    }`}
                  >
                    {c.change24h >= 0 ? "+" : ""}
                    {c.change24h}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-bg-card border border-border p-5 text-xs text-gray-400 leading-relaxed">
          Conversions execute at the mid-market rate at submission time.
          Spread and execution fees are quoted upfront — no hidden cost.
        </div>
      </div>
    </div>
  );
}

function SwapField({
  label,
  coin,
  coins,
  onCoinChange,
  value,
  onValueChange,
  readOnly,
}: {
  label: string;
  coin: Coin;
  coins: Coin[];
  onCoinChange: (sym: string) => void;
  value: string;
  onValueChange?: (v: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-bg-raised px-4 py-3.5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-wider text-gray-500">
          {label}
        </span>
        <span className="text-[11px] text-gray-500">
          ≈ ${(Number(value || 0) * coin.price).toLocaleString(undefined, {
            maximumFractionDigits: 2,
          })}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={value}
          readOnly={readOnly}
          onChange={
            onValueChange
              ? (e) => onValueChange(e.target.value.replace(/[^\d.]/g, ""))
              : undefined
          }
          placeholder="0.00"
          className="flex-1 bg-transparent text-2xl font-semibold focus:outline-none placeholder-gray-600 min-w-0"
        />
        <select
          value={coin.symbol}
          onChange={(e) => onCoinChange(e.target.value)}
          className="bg-bg-card border border-border rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:border-accent"
        >
          {coins.map((c) => (
            <option key={c.symbol} value={c.symbol}>
              {c.symbol}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
