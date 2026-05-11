"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import MiniChart from "@/components/feature/MiniChart";

type Pool = {
  symbol: string;
  name: string;
  apy: number;
  tvl: string;
  duration: string;
  risk: "Low" | "Medium" | "High";
};

const POOLS: Pool[] = [
  { symbol: "USDT", name: "Tether Stable Pool", apy: 7.8, tvl: "$48.2M", duration: "Flexible", risk: "Low" },
  { symbol: "BTC", name: "Bitcoin Yield", apy: 4.2, tvl: "$112.6M", duration: "30 days", risk: "Low" },
  { symbol: "ETH", name: "Ethereum Staking", apy: 5.5, tvl: "$86.3M", duration: "Flexible", risk: "Medium" },
  { symbol: "SOL", name: "Solana Validator", apy: 8.1, tvl: "$22.4M", duration: "60 days", risk: "Medium" },
  { symbol: "USDC", name: "USDC Money Market", apy: 6.4, tvl: "$71.0M", duration: "Flexible", risk: "Low" },
  { symbol: "AVAX", name: "Avalanche Delegated", apy: 9.2, tvl: "$8.1M", duration: "90 days", risk: "High" },
];

export default function EarnView() {
  const { show } = useToast();
  const [selected, setSelected] = useState<Pool>(POOLS[0]);
  const [amount, setAmount] = useState("");

  const principal = Number(amount) || 0;
  const projectedYear = principal * (selected.apy / 100);
  const projectedDay = projectedYear / 365;

  function stake() {
    if (principal <= 0) {
      show("Enter an amount to stake.", "error");
      return;
    }
    show(
      `Stake of $${principal} into ${selected.name} queued. Live staking will be enabled soon.`,
      "success",
    );
    setAmount("");
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="space-y-6">
        <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <div className="text-sm font-medium">Available pools</div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              Pick a pool to see projected yield
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                  <th className="px-5 py-3 font-medium">Pool</th>
                  <th className="px-5 py-3 font-medium">APY</th>
                  <th className="px-5 py-3 font-medium">TVL</th>
                  <th className="px-5 py-3 font-medium">Duration</th>
                  <th className="px-5 py-3 font-medium">Risk</th>
                </tr>
              </thead>
              <tbody>
                {POOLS.map((p) => (
                  <tr
                    key={p.symbol}
                    onClick={() => setSelected(p)}
                    className={`border-b border-border/60 last:border-0 cursor-pointer transition-colors ${
                      selected.symbol === p.symbol
                        ? "bg-accent/10"
                        : "hover:bg-bg-hover/60"
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="font-medium">{p.symbol}</div>
                      <div className="text-[11px] text-gray-500">{p.name}</div>
                    </td>
                    <td className="px-5 py-4 text-accent font-semibold">
                      {p.apy.toFixed(2)}%
                    </td>
                    <td className="px-5 py-4 font-mono text-gray-400">{p.tvl}</td>
                    <td className="px-5 py-4 text-gray-400">{p.duration}</td>
                    <td className="px-5 py-4">
                      <RiskBadge risk={p.risk} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="gradient-border rounded-2xl bg-bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-sm font-medium">
                {selected.name} — APY trend
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Last 30 days
              </div>
            </div>
            <div className="text-xs px-2 py-0.5 rounded bg-accent/15 text-accent">
              {selected.apy.toFixed(2)}%
            </div>
          </div>
          <MiniChart seed={selected.symbol.charCodeAt(0) * 3} />
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-bg-card border border-border p-5">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
            Stake into {selected.symbol}
          </div>
          <label className="block mb-3">
            <span className="text-xs text-gray-400 mb-1 block">
              Amount (USD)
            </span>
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="0.00"
              className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </label>

          <div className="space-y-2 mb-4 text-sm">
            <div className="flex items-center justify-between text-gray-400">
              <span>APY</span>
              <span className="text-accent font-medium">
                {selected.apy.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-400">
              <span>Daily yield</span>
              <span className="font-mono text-gray-200">
                ${projectedDay.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-400">
              <span>Yearly yield</span>
              <span className="font-mono text-gold">
                ${projectedYear.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-400">
              <span>Duration</span>
              <span>{selected.duration}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={stake}
            className="w-full bg-accent hover:bg-accent-hover text-white font-medium rounded-lg py-3"
          >
            Stake
          </button>
        </div>

        <div className="rounded-2xl bg-bg-card border border-border p-5 text-xs text-gray-400 leading-relaxed">
          Flexible pools have no lock-up; redemptions process within 24 hours.
          Fixed-term pools pay a higher APY but principal is locked until maturity.
        </div>
      </div>
    </div>
  );
}

function RiskBadge({ risk }: { risk: "Low" | "Medium" | "High" }) {
  const colors = {
    Low: "bg-accent/15 text-accent border-accent/40",
    Medium: "bg-gold/15 text-gold border-gold/40",
    High: "bg-red-500/15 text-red-400 border-red-500/40",
  };
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${colors[risk]}`}
    >
      {risk}
    </span>
  );
}
