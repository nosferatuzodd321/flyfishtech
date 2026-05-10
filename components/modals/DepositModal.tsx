"use client";

import { useEffect, useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";
import QRCode from "qrcode";

const WALLET = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";

const NETWORKS = [
  { id: "trc20", label: "USDT", sublabel: "TRC20 Network" },
  { id: "btc", label: "BTC", sublabel: "Bitcoin Network" },
  { id: "eth", label: "ETH", sublabel: "ERC20 Network" },
];

export default function DepositModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [active, setActive] = useState<string>("trc20");
  const { show } = useToast();

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(WALLET, {
      margin: 1,
      width: 220,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(WALLET);
      show("Address copied to clipboard", "success");
    } catch {
      show("Copy failed", "error");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Deposit" widthClass="max-w-lg">
      <div className="text-sm text-gray-400 mb-5 leading-relaxed">
        Send funds to one of the addresses below. Your balance will be updated
        after confirmation.
      </div>

      <div className="flex gap-2 mb-5">
        {NETWORKS.map((n) => (
          <button
            key={n.id}
            onClick={() => setActive(n.id)}
            className={`flex-1 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all border ${
              active === n.id
                ? "bg-accent/15 border-accent/40 text-accent"
                : "bg-bg-raised border-border text-gray-400 hover:bg-bg-hover"
            }`}
          >
            <div>{n.label}</div>
            <div className="text-[10px] font-normal opacity-70 mt-0.5">
              {n.sublabel}
            </div>
          </button>
        ))}
      </div>

      <div className="bg-bg-raised rounded-xl border border-border p-5 flex flex-col items-center">
        {qr ? (
          <div className="rounded-lg overflow-hidden bg-white p-2 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="wallet QR" width={200} height={200} />
          </div>
        ) : (
          <div className="w-[216px] h-[216px] bg-bg rounded-lg animate-pulse" />
        )}

        <div className="mt-5 w-full">
          <div className="text-[11px] uppercase tracking-wider text-gray-500 mb-1.5">
            Wallet Address
          </div>
          <div className="flex items-stretch gap-2">
            <div className="flex-1 bg-bg border border-border rounded-lg px-3 py-2.5 text-xs sm:text-sm font-mono break-all text-gray-200">
              {WALLET}
            </div>
            <button
              onClick={copy}
              className="shrink-0 px-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors flex items-center gap-1.5"
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <rect
                  x="9"
                  y="9"
                  width="11"
                  height="11"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M5 15V5a2 2 0 0 1 2-2h10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              Copy
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 text-xs text-gray-500">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-4 h-4 mt-0.5 shrink-0 text-gold"
        >
          <path
            d="M12 9v4M12 17h.01"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
        Only send the selected asset on its network. Sending on the wrong
        network may result in loss of funds.
      </div>
    </Modal>
  );
}
