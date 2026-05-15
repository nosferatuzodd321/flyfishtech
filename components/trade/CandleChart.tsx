"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Candle = {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateCandles(
  symbol: string,
  timeframe: string,
  basePrice: number,
  count: number,
): Candle[] {
  if (!basePrice) return [];
  const seed =
    symbol.charCodeAt(0) * 13 +
    symbol.charCodeAt(1 % symbol.length) * 7 +
    timeframe.charCodeAt(0);
  const rand = seededRandom(seed);
  const candles: Candle[] = [];
  // Work backwards from basePrice to build history with upward drift that lands on basePrice.
  let price = basePrice;
  const volatility =
    timeframe === "1m"  ? 0.0006
    : timeframe === "2m"  ? 0.0009
    : timeframe === "3m"  ? 0.0012
    : timeframe === "5m"  ? 0.0016
    : timeframe === "10m" ? 0.0022
    : timeframe === "15m" ? 0.0028
    : timeframe === "30m" ? 0.003
    : timeframe === "1H"  ? 0.004
    : timeframe === "4H"  ? 0.008
    : timeframe === "1D"  ? 0.015
    : timeframe === "1W"  ? 0.03
    : 0.05;
  for (let i = count - 1; i >= 0; i--) {
    const drift = (rand() - 0.5) * volatility * price;
    const prevClose = price - drift;
    const open = prevClose;
    const close = price;
    const wickUp = Math.abs((rand() - 0.5) * volatility * 0.5) * price;
    const wickDown = Math.abs((rand() - 0.5) * volatility * 0.5) * price;
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;
    const volume = rand() * 1_000_000 + 100_000;
    candles[i] = { open, high, low, close: i === count - 1 ? basePrice : close, volume };
    price = prevClose;
  }
  return candles;
}

export default function CandleChart({
  symbol,
  basePrice,
  timeframe,
  up,
}: {
  symbol: string;
  basePrice: number;
  tint?: string;
  timeframe: string;
  up: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver((entries) => {
      for (const e of entries) {
        setWidth(e.contentRect.width);
      }
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const count = 64;
  const baseCandles = useMemo(
    () => generateCandles(symbol, timeframe, basePrice, count),
    [symbol, timeframe, basePrice, count],
  );

  // Make the last candle track the live price so the chart visibly moves.
  const candles: Candle[] = useMemo(() => {
    if (!baseCandles.length) return [];
    const last = baseCandles[baseCandles.length - 1];
    const live = {
      ...last,
      close: basePrice,
      high: Math.max(last.high, basePrice),
      low: Math.min(last.low, basePrice),
    };
    return [...baseCandles.slice(0, -1), live];
  }, [baseCandles, basePrice]);

  const height = 380;
  const chartHeight = 280;
  const volHeight = 70;
  const padding = { top: 10, right: 50, bottom: 20, left: 10 };

  if (!candles.length) {
    return (
      <div
        ref={containerRef}
        style={{ height }}
        className="flex items-center justify-center text-sm text-gray-500"
      >
        Loading chart...
      </div>
    );
  }

  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const range = max - min || 1;
  const pad = range * 0.1;
  const yMin = min - pad;
  const yMax = max + pad;
  const yRange = yMax - yMin;

  const innerWidth = Math.max(300, width - padding.left - padding.right);
  const candleW = (innerWidth / candles.length) * 0.7;
  const stepX = innerWidth / candles.length;

  function yFor(v: number) {
    return padding.top + chartHeight - ((v - yMin) / yRange) * chartHeight;
  }

  const maxVol = Math.max(...candles.map((c) => c.volume));

  // Horizontal grid lines & right-axis price labels
  const gridCount = 5;
  const gridLines = Array.from({ length: gridCount }, (_, i) => {
    const v = yMin + (yRange * i) / (gridCount - 1);
    return { v, y: yFor(v) };
  });

  const accent = up ? "#14b8a6" : "#f87171";

  return (
    <div ref={containerRef} className="relative">
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${innerWidth + padding.left + padding.right} ${height}`}
        preserveAspectRatio="none"
        className="block"
      >
        <defs>
          <linearGradient id="chart-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Area fill under close line */}
        <path
          d={(() => {
            const path = candles
              .map((c, i) => {
                const x = padding.left + i * stepX + stepX / 2;
                const y = yFor(c.close);
                return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
              })
              .join(" ");
            const firstX = padding.left + stepX / 2;
            const lastX = padding.left + (candles.length - 1) * stepX + stepX / 2;
            const bottom = padding.top + chartHeight;
            return `${path} L${lastX},${bottom} L${firstX},${bottom} Z`;
          })()}
          fill="url(#chart-bg)"
        />

        {/* Grid lines */}
        {gridLines.map((g, i) => (
          <g key={i}>
            <line
              x1={padding.left}
              x2={padding.left + innerWidth}
              y1={g.y}
              y2={g.y}
              stroke="rgb(var(--c-border))"
              strokeOpacity="0.4"
              strokeDasharray="2 4"
            />
            <text
              x={padding.left + innerWidth + 6}
              y={g.y + 3}
              fontSize="10"
              fill="rgb(var(--c-gray-500))"
              fontFamily="monospace"
            >
              {g.v >= 100 ? g.v.toFixed(0) : g.v >= 1 ? g.v.toFixed(2) : g.v.toFixed(4)}
            </text>
          </g>
        ))}

        {/* Candles */}
        {candles.map((c, i) => {
          const x = padding.left + i * stepX + stepX / 2;
          const isUp = c.close >= c.open;
          const color = isUp ? "#14b8a6" : "#f87171";
          const bodyTop = yFor(Math.max(c.open, c.close));
          const bodyBot = yFor(Math.min(c.open, c.close));
          const bodyH = Math.max(1, bodyBot - bodyTop);
          return (
            <g key={i}>
              {/* wick */}
              <line
                x1={x}
                x2={x}
                y1={yFor(c.high)}
                y2={yFor(c.low)}
                stroke={color}
                strokeWidth="1"
              />
              {/* body */}
              <rect
                x={x - candleW / 2}
                y={bodyTop}
                width={candleW}
                height={bodyH}
                fill={isUp ? color : color}
                opacity={isUp ? 1 : 0.9}
              />
            </g>
          );
        })}

        {/* Current price line */}
        <line
          x1={padding.left}
          x2={padding.left + innerWidth}
          y1={yFor(basePrice)}
          y2={yFor(basePrice)}
          stroke={accent}
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <rect
          x={padding.left + innerWidth}
          y={yFor(basePrice) - 9}
          width="46"
          height="18"
          fill={accent}
          rx="3"
        />
        <text
          x={padding.left + innerWidth + 23}
          y={yFor(basePrice) + 4}
          fontSize="10"
          fill="#fff"
          fontFamily="monospace"
          textAnchor="middle"
          fontWeight="600"
        >
          {basePrice >= 100
            ? basePrice.toFixed(2)
            : basePrice >= 1
              ? basePrice.toFixed(3)
              : basePrice.toFixed(5)}
        </text>

        {/* Volume bars */}
        <g transform={`translate(0, ${padding.top + chartHeight + 10})`}>
          {candles.map((c, i) => {
            const x = padding.left + i * stepX + stepX / 2;
            const isUp = c.close >= c.open;
            const h = (c.volume / maxVol) * volHeight;
            return (
              <rect
                key={i}
                x={x - candleW / 2}
                y={volHeight - h}
                width={candleW}
                height={h}
                fill={isUp ? "#14b8a6" : "#f87171"}
                opacity="0.35"
              />
            );
          })}
        </g>
      </svg>

    </div>
  );
}
