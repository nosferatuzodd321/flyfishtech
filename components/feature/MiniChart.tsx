"use client";

import { useEffect, useState } from "react";

/**
 * Deterministic "walking" line chart. Seeded by `seed` so two charts with
 * the same seed look the same, but they animate independently. Not real
 * market data — purely visual to make these placeholder pages look alive.
 */
export default function MiniChart({
  seed,
  color = "#14b8a6",
  height = 160,
  positive = true,
}: {
  seed: number;
  color?: string;
  height?: number;
  positive?: boolean;
}) {
  const POINTS = 48;
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setShift((s) => s + 1), 1500);
    return () => clearInterval(i);
  }, []);

  // Pseudo-random walk seeded with `seed + shift`. Same input → same output.
  const values: number[] = [];
  let v = 50;
  let rngSeed = seed + shift;
  for (let i = 0; i < POINTS; i++) {
    rngSeed = (rngSeed * 9301 + 49297) % 233280;
    const r = rngSeed / 233280;
    const drift = positive ? 0.15 : -0.1;
    v += (r - 0.5) * 6 + drift;
    v = Math.max(10, Math.min(90, v));
    values.push(v);
  }

  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const W = 600;
  const H = height;
  const pad = 4;

  const path = values
    .map((y, i) => {
      const x = (i / (POINTS - 1)) * (W - pad * 2) + pad;
      const yPos = H - ((y - min) / range) * (H - pad * 2) - pad;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yPos.toFixed(1)}`;
    })
    .join(" ");

  const areaPath =
    path +
    ` L${W - pad},${H} L${pad},${H} Z`;

  const gradId = `chart-grad-${seed}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
