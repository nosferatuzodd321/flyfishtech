"use client";

import { useEffect, useState } from "react";
import { formatDate, formatInr } from "@/lib/format";

type Withdrawal = {
  id: number;
  amount: number;
  method: "bank" | "crypto";
  bank_name: string;
  account_holder: string;
  account_number: string;
  ifsc: string;
  wallet_address: string | null;
  network: string | null;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created_at: string;
  processed_at: string | null;
};

export default function WithdrawalsHistory() {
  const [rows, setRows] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/withdrawals");
        if (!res.ok) return;
        const d = await res.json();
        if (!cancelled) setRows(d.withdrawals);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="px-6 py-5 border-b border-border">
        <div className="font-medium">Withdrawal history</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Status updates from our team show up here. If we reject a request,
          you&apos;ll find the reason next to it.
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
      ) : rows.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-500">
          No withdrawals yet.
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map((w) => {
            const isCrypto = w.method === "crypto";
            return (
              <li key={w.id} className="px-6 py-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-base">
                        {formatInr(w.amount)}
                      </span>
                      <StatusPill status={w.status} />
                      {isCrypto && (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border bg-purple-500/15 text-purple-400 border-purple-500/40">
                          USDT
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-1 truncate">
                      {isCrypto ? (
                        <>
                          {w.network} &middot;{" "}
                          <span className="font-mono">
                            {w.wallet_address
                              ? `${w.wallet_address.slice(0, 8)}...${w.wallet_address.slice(-6)}`
                              : "—"}
                          </span>
                        </>
                      ) : (
                        <>
                          {w.bank_name} &middot; ••••{w.account_number.slice(-4)}{" "}
                          {w.ifsc &&
                            w.ifsc !== "IBAN-PK" &&
                            w.ifsc !== "MOBILE-PK" && (
                              <>&middot; <span className="font-mono">{w.ifsc}</span></>
                            )}
                          {w.ifsc === "IBAN-PK" && (
                            <span className="text-gray-500"> &middot; IBAN</span>
                          )}
                          {w.ifsc === "MOBILE-PK" && (
                            <span className="text-gray-500"> &middot; Mobile wallet</span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-gray-500 shrink-0">
                    <div>Requested {formatDate(w.created_at)}</div>
                    {w.processed_at && (
                      <div className="mt-0.5">
                        {w.status === "approved" ? "Approved" : "Rejected"}{" "}
                        {formatDate(w.processed_at)}
                      </div>
                    )}
                  </div>
                </div>

                {w.status === "rejected" && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2.5 text-xs">
                    <div className="text-red-300 font-medium mb-0.5">
                      Reason for rejection
                    </div>
                    <div className="text-gray-300 whitespace-pre-wrap">
                      {w.note?.trim() ||
                        "Our team rejected this withdrawal but didn't leave a note. Contact support if you'd like more detail. Your balance has been refunded."}
                    </div>
                  </div>
                )}

                {w.status === "approved" && w.note?.trim() && (
                  <div className="mt-3 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5 text-xs">
                    <div className="text-accent font-medium mb-0.5">Note from team</div>
                    <div className="text-gray-300 whitespace-pre-wrap">{w.note}</div>
                  </div>
                )}

                {w.status === "pending" && (
                  <div className="mt-3 text-[11px] text-gray-500">
                    Awaiting review. {isCrypto
                      ? "Crypto withdrawals are typically processed within a few hours."
                      : "Most requests are processed within 24–48 hours."}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StatusPill({ status }: { status: "pending" | "approved" | "rejected" }) {
  const styles = {
    pending: "bg-gold/15 text-gold border-gold/40",
    approved: "bg-accent/15 text-accent border-accent/40",
    rejected: "bg-red-500/15 text-red-400 border-red-500/40",
  };
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${styles[status]}`}
    >
      {status}
    </span>
  );
}
