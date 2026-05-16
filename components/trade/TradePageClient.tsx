"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "../Toast";
import { formatPrice, formatUsd, formatCompact } from "@/lib/format";
import type { CoinPrice } from "@/lib/prices";
import CandleChart from "./CandleChart";
import OrderBook from "./OrderBook";
import RecentTrades from "./RecentTrades";

const COINS = [
  { symbol: "BTC", name: "Bitcoin", tint: "#f7931a" },
  { symbol: "ETH", name: "Ethereum", tint: "#627eea" },
  { symbol: "LTC", name: "Litecoin", tint: "#345d9d" },
  { symbol: "XRP", name: "Ripple", tint: "#00aae4" },
  { symbol: "ADA", name: "Cardano", tint: "#0033ad" },
  { symbol: "SOL", name: "Solana", tint: "#9945ff" },
  { symbol: "DOGE", name: "Dogecoin", tint: "#c2a633" },
];

const TIMEFRAMES = ["1m", "2m", "3m", "5m", "10m", "15m", "30m", "1H", "4H", "1D", "1W", "1M"] as const;
type Timeframe = (typeof TIMEFRAMES)[number];
type OrderType = "market" | "limit" | "stop";
type Side = "buy" | "sell";

const QUICK_AMOUNTS = [25, 100, 250, 500];

export default function TradePageClient({ balance: initialBalance }: { balance: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const { show } = useToast();

  const initialSymbol = params.get("coin") ?? "BTC";
  const [symbol, setSymbol] = useState(initialSymbol);
  const [prices, setPrices] = useState<CoinPrice[]>([]);
  const [tickPrices, setTickPrices] = useState<Record<string, number>>({});
  const [balance, setBalance] = useState(initialBalance);
  const [timeframe, setTimeframe] = useState<Timeframe>("1D");
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [side, setSide] = useState<Side>("buy");
  const [amount, setAmount] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [leverage, setLeverage] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const coin = useMemo(
    () => COINS.find((c) => c.symbol === symbol) ?? COINS[0],
    [symbol],
  );

  const basePrice = useMemo(() => {
    const p = prices.find((x) => x.symbol === symbol);
    return p?.price ?? 0;
  }, [prices, symbol]);

  // Tick the price locally every ~1.2s to feel alive
  useEffect(() => {
    if (!basePrice) return;
    setTickPrices((t) => ({ ...t, [symbol]: basePrice }));
    const id = setInterval(() => {
      setTickPrices((t) => {
        const current = t[symbol] ?? basePrice;
        const drift = (Math.random() - 0.5) * 0.002 * current; // ±0.2%
        return { ...t, [symbol]: Math.max(0.0001, current + drift) };
      });
    }, 1200);
    return () => clearInterval(id);
  }, [symbol, basePrice]);

  const livePrice = tickPrices[symbol] ?? basePrice;
  const coinData = prices.find((p) => p.symbol === symbol);
  const change24h = coinData?.change24h ?? 0;
  const up = change24h >= 0;

  const loadPrices = useCallback(async () => {
    try {
      const res = await fetch("/api/prices");
      if (res.ok) {
        const d = await res.json();
        setPrices(d.prices);
      }
    } catch {}
  }, []);

  const loadBalance = useCallback(async () => {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const d = await res.json();
        setBalance(d.balance);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadPrices();
    const i = setInterval(loadPrices, 30_000);
    return () => clearInterval(i);
  }, [loadPrices]);

  const amt = Number(amount);
  const amtValid = Number.isFinite(amt) && amt > 0;
  const insufficient = side === "buy" && amtValid && amt > balance;
  const belowMin = amtValid && amt < 1;

  const effectivePrice = useMemo(() => {
    if (orderType === "limit" && limitPrice) {
      const n = Number(limitPrice);
      return Number.isFinite(n) && n > 0 ? n : livePrice;
    }
    return livePrice;
  }, [orderType, limitPrice, livePrice]);

  const coinUnits = effectivePrice > 0 ? amt / effectivePrice : 0;
  const positionValue = amt * leverage;
  const liquidationPrice =
    side === "buy"
      ? effectivePrice * (1 - 0.9 / leverage)
      : effectivePrice * (1 + 0.9 / leverage);
  const fee = amt * 0.001;

  async function submitTrade() {
    if (!amtValid) return show("Enter a valid amount", "error");
    if (belowMin) return show("Minimum trade amount is $1.00", "error");
    if (insufficient)
      return show("Insufficient balance — please deposit funds first", "error");

    setSubmitting(true);
    try {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coin: symbol,
          amount: amt,
          side: side === "buy" ? "long" : "short",
          leverage,
          // Snapshot the price the user actually saw at submit. The server
          // stores it; closing later yields a real entry/exit pair.
          entry_price: livePrice,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(data.error || "Trade failed", "error");
        return;
      }
      show(
        `${side === "buy" ? "Long" : "Short"} position opened · ${symbol}`,
        "success",
      );
      setAmount("");
      loadBalance();
    } finally {
      setSubmitting(false);
    }
  }

  const priceDp = livePrice >= 100 ? 2 : livePrice >= 1 ? 4 : 6;

  return (
    <div className="space-y-4">
      {/* Header: coin selector + live price */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/home")}
            className="p-2 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover text-gray-300"
            aria-label="Back to dashboard"
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <CoinSelector current={symbol} onChange={setSymbol} prices={prices} />
        </div>
        <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-gray-500">
              Price
            </div>
            <div
              className={`text-2xl font-semibold font-mono tabular-nums transition-colors ${
                up ? "text-accent" : "text-red-400"
              }`}
              style={{ minWidth: "140px" }}
            >
              {livePrice > 0
                ? formatPrice(
                    Number(livePrice.toFixed(priceDp > 2 ? priceDp : 2)),
                  )
                : "—"}
            </div>
          </div>
          <StatInline label="24h change" value={`${up ? "+" : ""}${change24h.toFixed(2)}%`} tint={up ? "accent" : "red"} />
          <StatInline
            label="24h high"
            value={coinData?.high24h ? formatPrice(coinData.high24h) : "—"}
          />
          <StatInline
            label="24h low"
            value={coinData?.low24h ? formatPrice(coinData.low24h) : "—"}
          />
          <StatInline
            label="24h vol"
            value={coinData?.volume24h ? formatCompact(coinData.volume24h) : "—"}
          />
          <StatInline
            label="mkt cap"
            value={coinData?.marketCap ? formatCompact(coinData.marketCap) : "—"}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] xl:grid-cols-[1fr_280px_320px] gap-4">
        {/* Chart */}
        <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-3">
            {/* Scrollable timeframe strip */}
            <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none flex-1 min-w-0">
              {/* Divider separates minutes from the hour+ group */}
              {TIMEFRAMES.map((tf) =>
                tf === "1H" ? (
                  <React.Fragment key={tf}>
                    <span className="w-px h-4 bg-border mx-1.5 shrink-0" />
                    <button
                      onClick={() => setTimeframe(tf)}
                      className={`shrink-0 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        timeframe === tf
                          ? "bg-accent text-white"
                          : "text-gray-400 hover:text-gray-100 hover:bg-bg-raised"
                      }`}
                    >
                      {tf}
                    </button>
                  </React.Fragment>
                ) : (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`shrink-0 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      timeframe === tf
                        ? "bg-accent text-white"
                        : "text-gray-400 hover:text-gray-100 hover:bg-bg-raised"
                    }`}
                  >
                    {tf}
                  </button>
                ),
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <ChartIconBtn label="Indicators" />
              <ChartIconBtn label="Fullscreen" />
            </div>
          </div>
          <CandleChart
            symbol={symbol}
            basePrice={livePrice}
            tint={coin.tint}
            timeframe={timeframe}
            up={up}
          />
          <div className="px-4 py-2 border-t border-border grid grid-cols-4 text-[11px] text-gray-500">
            <span>O {formatPrice(livePrice * 0.998)}</span>
            <span className="text-accent">H {formatPrice(livePrice * 1.003)}</span>
            <span className="text-red-400">L {formatPrice(livePrice * 0.995)}</span>
            <span>C {formatPrice(livePrice)}</span>
          </div>
        </div>

        {/* Order book */}
        <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="text-sm font-medium">Order book</div>
            <div className="text-[10px] text-gray-500 font-mono">
              {symbol}/USD
            </div>
          </div>
          <OrderBook basePrice={livePrice} />
        </div>

        {/* Trade form */}
        <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden xl:row-span-2">
          <div className="flex">
            <button
              onClick={() => setSide("buy")}
              className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                side === "buy"
                  ? "bg-accent text-white"
                  : "bg-bg-raised text-gray-400 hover:text-gray-200"
              }`}
            >
              Buy / Long
            </button>
            <button
              onClick={() => setSide("sell")}
              className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                side === "sell"
                  ? "bg-red-500 text-white"
                  : "bg-bg-raised text-gray-400 hover:text-gray-200"
              }`}
            >
              Sell / Short
            </button>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-1 p-1 bg-bg-raised rounded-lg text-xs">
              {(["market", "limit", "stop"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`flex-1 py-1.5 rounded-md font-medium capitalize transition-colors ${
                    orderType === t
                      ? "bg-bg-card text-gray-100"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-gray-400">Available</span>
                <button
                  onClick={() => setAmount(String(balance.toFixed(2)))}
                  className="text-xs text-accent hover:underline font-mono"
                >
                  {formatUsd(balance)}
                </button>
              </div>
              {orderType !== "market" && (
                <div className="mb-2">
                  <label className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                    {orderType === "limit" ? "Limit price" : "Stop price"}
                  </label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      value={limitPrice}
                      onChange={(e) => setLimitPrice(e.target.value)}
                      placeholder={livePrice.toFixed(priceDp)}
                      className="w-full bg-bg-raised border border-border rounded-lg pl-7 pr-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent font-mono"
                    />
                  </div>
                </div>
              )}
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Amount (USD)
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className={`w-full bg-bg-raised border rounded-lg pl-7 pr-3 py-2.5 text-lg font-medium text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-1 font-mono ${
                    insufficient || belowMin
                      ? "border-red-500/60 focus:border-red-500 focus:ring-red-500"
                      : "border-border focus:border-accent focus:ring-accent"
                  }`}
                />
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {QUICK_AMOUNTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setAmount(String(q))}
                    className="text-xs py-1.5 rounded-md bg-bg border border-border hover:bg-bg-hover text-gray-300"
                  >
                    ${q}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {[0.25, 0.5, 0.75, 1].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      setAmount(String((balance * f).toFixed(2)))
                    }
                    className="text-xs py-1.5 rounded-md bg-bg border border-border hover:bg-bg-hover text-gray-300"
                  >
                    {Math.round(f * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-400">Leverage</span>
                <span className="font-mono text-gray-100">{leverage}×</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="1"
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full accent-accent"
              />
              <div className="flex justify-between text-[10px] text-gray-500 mt-1 font-mono">
                <span>1×</span>
                <span>5×</span>
                <span>10×</span>
                <span>20×</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs rounded-lg bg-bg-raised/60 border border-border p-3">
              <KV label="Est. units" value={`${coinUnits.toFixed(coinUnits < 1 ? 6 : 4)} ${symbol}`} />
              <KV
                label="Position value"
                value={formatUsd(positionValue)}
                accent={leverage > 1}
              />
              <KV
                label="Liq. price (est.)"
                value={
                  amtValid && leverage > 1
                    ? formatPrice(liquidationPrice)
                    : "—"
                }
                tint={amtValid && leverage > 1 ? "red" : undefined}
              />
              <KV label="Fee (0.10%)" value={formatUsd(fee)} />
              <div className="border-t border-border/60 pt-1.5 mt-1.5">
                <KV
                  label="Total"
                  value={formatUsd(amt + fee)}
                  bold
                />
              </div>
            </div>

            {belowMin && (
              <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                Minimum trade amount is $1.00.
              </div>
            )}
            {insufficient && (
              <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center justify-between gap-2">
                <span>Insufficient balance</span>
                <button
                  onClick={() => router.push("/home")}
                  className="shrink-0 px-2 py-0.5 rounded bg-red-500/20 text-red-200 hover:bg-red-500/30 font-medium text-[11px]"
                >
                  Deposit
                </button>
              </div>
            )}

            <button
              onClick={submitTrade}
              disabled={submitting || !amtValid || insufficient || belowMin}
              className={`w-full py-3 rounded-lg font-semibold transition-colors text-white ${
                side === "buy"
                  ? "bg-accent hover:bg-accent-hover"
                  : "bg-red-500 hover:bg-red-600"
              } disabled:bg-bg-raised disabled:text-gray-500 disabled:cursor-not-allowed`}
            >
              {submitting
                ? "Placing..."
                : `${side === "buy" ? "Buy" : "Sell"} ${symbol}`}
            </button>

            <div className="text-[10px] text-gray-500 leading-relaxed">
              By placing this order, you agree to the{" "}
              <a
                href="/terms"
                className="text-accent hover:underline"
              >
                Terms of Service
              </a>
              . Crypto trading carries substantial risk.
            </div>
          </div>
        </div>

        {/* Recent trades feed (below chart) */}
        <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="text-sm font-medium">Market trades</div>
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Live
            </div>
          </div>
          <RecentTrades basePrice={livePrice} symbol={symbol} />
        </div>
      </div>
    </div>
  );
}

function CoinSelector({
  current,
  onChange,
  prices,
}: {
  current: string;
  onChange: (s: string) => void;
  prices: CoinPrice[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);
  const coin = COINS.find((c) => c.symbol === current) ?? COINS[0];
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 pl-1 pr-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover transition-colors"
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{ background: coin.tint }}
        >
          {coin.symbol[0]}
        </div>
        <div className="text-left">
          <div className="text-sm font-semibold leading-tight">
            {coin.symbol}/USD
          </div>
          <div className="text-[10px] text-gray-500 leading-tight">
            {coin.name}
          </div>
        </div>
        <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-gray-400">
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-bg-card border border-border shadow-xl z-20 overflow-hidden animate-scale-in">
          <div className="px-3 py-2 border-b border-border text-[10px] uppercase tracking-wider text-gray-500 font-semibold flex items-center justify-between">
            <span>Markets</span>
            <span>24h</span>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {COINS.map((c) => {
              const p = prices.find((x) => x.symbol === c.symbol);
              const pUp = (p?.change24h ?? 0) >= 0;
              return (
                <button
                  key={c.symbol}
                  onClick={() => {
                    onChange(c.symbol);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-bg-hover transition-colors ${
                    c.symbol === current ? "bg-accent/10" : ""
                  }`}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                    style={{ background: c.tint }}
                  >
                    {c.symbol[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{c.symbol}</div>
                    <div className="text-[10px] text-gray-500 truncate">
                      {c.name}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono text-gray-200">
                      {p?.price ? formatPrice(p.price) : "—"}
                    </div>
                    {p?.change24h != null && (
                      <div
                        className={`text-[10px] font-mono ${
                          pUp ? "text-accent" : "text-red-400"
                        }`}
                      >
                        {pUp ? "+" : ""}
                        {p.change24h.toFixed(2)}%
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatInline({
  label,
  value,
  tint,
}: {
  label: string;
  value: string;
  tint?: "accent" | "red";
}) {
  const tintCls =
    tint === "accent"
      ? "text-accent"
      : tint === "red"
        ? "text-red-400"
        : "text-gray-200";
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-gray-500">
        {label}
      </div>
      <div className={`text-sm font-mono tabular-nums ${tintCls}`}>{value}</div>
    </div>
  );
}

function ChartIconBtn({ label }: { label: string }) {
  return (
    <button
      className="px-2 py-1 text-[11px] text-gray-400 hover:text-gray-100 hover:bg-bg-raised rounded-md transition-colors"
      title={label}
    >
      {label}
    </button>
  );
}

function KV({
  label,
  value,
  bold,
  accent,
  tint,
}: {
  label: string;
  value: string;
  bold?: boolean;
  accent?: boolean;
  tint?: "red";
}) {
  const tintCls =
    tint === "red"
      ? "text-red-400"
      : accent
        ? "text-gold"
        : "text-gray-100";
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-500">{label}</span>
      <span
        className={`font-mono tabular-nums ${bold ? "font-semibold text-base" : ""} ${tintCls}`}
      >
        {value}
      </span>
    </div>
  );
}
