"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";

type Network = {
  symbol: string;
  name: string;
  network: string;
  fee: number;
  feeSym: string;
  minSend: number;
};

const NETWORKS: Network[] = [
  { symbol: "BTC", name: "Bitcoin", network: "Bitcoin", fee: 0.00012, feeSym: "BTC", minSend: 0.0002 },
  { symbol: "ETH", name: "Ethereum", network: "Ethereum (ERC-20)", fee: 0.0008, feeSym: "ETH", minSend: 0.005 },
  { symbol: "USDT", name: "Tether", network: "TRC-20", fee: 1, feeSym: "USDT", minSend: 5 },
  { symbol: "USDT", name: "Tether", network: "ERC-20", fee: 8, feeSym: "USDT", minSend: 20 },
  { symbol: "SOL", name: "Solana", network: "Solana", fee: 0.0001, feeSym: "SOL", minSend: 0.01 },
  { symbol: "USDC", name: "USD Coin", network: "Polygon", fee: 0.5, feeSym: "USDC", minSend: 5 },
];

type SentTx = {
  id: string;
  symbol: string;
  amount: string;
  to: string;
  status: "pending" | "complete";
  time: string;
};

export default function SendView() {
  const { show } = useToast();
  const [net, setNet] = useState<Network>(NETWORKS[0]);
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [recent, setRecent] = useState<SentTx[]>([
    {
      id: "tx_a91b",
      symbol: "USDT",
      amount: "120.00",
      to: "T9X…u4kP",
      status: "complete",
      time: "2 hr ago",
    },
    {
      id: "tx_5fc2",
      symbol: "BTC",
      amount: "0.0045",
      to: "bc1q…7lwn",
      status: "complete",
      time: "yesterday",
    },
  ]);

  function send() {
    if (!address.trim()) {
      show("Enter a destination address.", "error");
      return;
    }
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0) {
      show("Enter a valid amount.", "error");
      return;
    }
    if (a < net.minSend) {
      show(`Minimum send is ${net.minSend} ${net.symbol}.`, "error");
      return;
    }

    const masked =
      address.length > 12
        ? `${address.slice(0, 4)}…${address.slice(-4)}`
        : address;

    setRecent((r) => [
      {
        id: `tx_${Math.random().toString(36).slice(2, 7)}`,
        symbol: net.symbol,
        amount: a.toString(),
        to: masked,
        status: "pending",
        time: "just now",
      },
      ...r,
    ]);
    show("Send queued. Confirmation will arrive on-chain shortly.", "success");
    setAmount("");
    setAddress("");
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="space-y-6">
        <div className="gradient-border rounded-2xl bg-bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-medium">Send crypto</div>
            <div className="text-[11px] text-gray-500">
              Double-check the address before sending
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Asset & network</span>
              <select
                value={`${net.symbol}-${net.network}`}
                onChange={(e) => {
                  const found = NETWORKS.find(
                    (n) => `${n.symbol}-${n.network}` === e.target.value,
                  );
                  if (found) setNet(found);
                }}
                className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              >
                {NETWORKS.map((n) => (
                  <option key={`${n.symbol}-${n.network}`} value={`${n.symbol}-${n.network}`}>
                    {n.symbol} · {n.network}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Amount</span>
              <input
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder={`Min ${net.minSend} ${net.symbol}`}
                className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </label>
          </div>

          <label className="block mb-3">
            <span className="text-xs text-gray-400 mb-1 block">
              Destination address ({net.network})
            </span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={`Paste a ${net.network} address`}
              className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </label>

          <div className="rounded-lg bg-bg-raised border border-border p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-gray-400">
              <span>Network fee</span>
              <span className="font-mono text-gray-200">
                {net.fee} {net.feeSym}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-400">
              <span>You send</span>
              <span className="font-mono text-gray-200">
                {amount || "0"} {net.symbol}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-400 pt-1.5 border-t border-border">
              <span>Recipient receives</span>
              <span className="font-mono text-gold">
                {Math.max(0, (Number(amount) || 0) - net.fee).toFixed(6)}{" "}
                {net.symbol}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={send}
            className="mt-5 w-full bg-accent hover:bg-accent-hover text-white font-medium rounded-lg py-3"
          >
            Review & send
          </button>
        </div>

        <div className="rounded-2xl bg-red-500/5 border border-red-500/30 p-4 text-xs text-red-300 leading-relaxed">
          <div className="font-medium mb-1">
            Sending to the wrong network burns the funds.
          </div>
          Crypto transactions are irreversible. The network you choose above must
          match the network of the destination address — e.g. sending USDT-ERC-20
          to a TRC-20 address will lose the transfer.
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-bg-card border border-border p-5">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
            Recent sends
          </div>
          {recent.length === 0 ? (
            <div className="text-xs text-gray-500">No transfers yet.</div>
          ) : (
            <ul className="space-y-3">
              {recent.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 text-sm border-b border-border/60 last:border-0 pb-2 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {t.amount} {t.symbol}
                    </div>
                    <div className="text-[11px] text-gray-500 truncate font-mono">
                      to {t.to}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] uppercase font-semibold tracking-wider ${
                        t.status === "pending" ? "text-gold" : "text-accent"
                      }`}
                    >
                      {t.status}
                    </span>
                    <div className="text-[11px] text-gray-500">{t.time}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-bg-card border border-border p-5 text-xs text-gray-400 leading-relaxed">
          Most networks confirm within 5–15 minutes. Bitcoin transactions may
          take up to 60 minutes depending on mempool congestion.
        </div>
      </div>
    </div>
  );
}
