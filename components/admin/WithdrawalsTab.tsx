"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate, formatInr } from "@/lib/format";
import { useToast } from "../Toast";

type AdminWithdrawal = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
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

type StatusFilter = "pending" | "all";

export default function WithdrawalsTab() {
  const [rows, setRows] = useState<AdminWithdrawal[]>([]);
  const [total, setTotal] = useState(0);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("pending");
  const [busy, setBusy] = useState<number | null>(null);
  const { show } = useToast();

  const LIMIT = 50;

  const load = useCallback(
    async (p: number, f: StatusFilter) => {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(p),
        limit: String(LIMIT),
        status: f === "pending" ? "pending" : "all",
      });
      const res = await fetch(`/api/admin/withdrawals?${params}`);
      if (res.ok) {
        const d = await res.json();
        setRows(d.withdrawals);
        setTotal(d.total);
        setPendingTotal(d.pendingTotal);
        setPages(d.pages);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    load(page, filter);
  }, [load, page, filter]);

  function handleFilterChange(f: StatusFilter) {
    setFilter(f);
    setPage(1);
  }

  async function act(id: number, action: "approve" | "reject") {
    if (busy) return;
    const note =
      action === "reject"
        ? prompt("Optional: reason for rejection (shown to user).") ?? null
        : null;
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(d.error || "Action failed", "error");
        return;
      }
      show(`Withdrawal ${action}d.`, "success");
      await load(page, filter);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="font-medium">Withdrawals</div>
          <div className="text-xs text-gray-500 mt-0.5">
            {pendingTotal} pending &middot; {filter === "pending" ? total : total} shown
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-bg-raised border border-border rounded-lg">
            <FilterBtn
              active={filter === "pending"}
              onClick={() => handleFilterChange("pending")}
              label="Pending"
            />
            <FilterBtn
              active={filter === "all"}
              onClick={() => handleFilterChange("all")}
              label="All"
            />
          </div>
          <button
            onClick={() => load(page, filter)}
            className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-gray-500 text-sm">Loading...</div>
      ) : rows.length === 0 ? (
        <div className="p-10 text-center text-gray-500 text-sm">
          {filter === "pending"
            ? "No pending withdrawals."
            : "No withdrawals yet."}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {rows.map((w) => {
            const isCrypto = w.method === "crypto";
            return (
              <div key={w.id} className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="space-y-1 min-w-[220px]">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-100">{w.user_name}</span>
                      {isCrypto && (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-purple-500/15 text-purple-400 border border-purple-500/30">
                          USDT
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{w.user_email}</div>
                    <div className="text-[11px] text-gray-500">
                      Requested {formatDate(w.created_at)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gold">
                      {formatInr(w.amount)}
                    </div>
                    <StatusPill status={w.status} />
                  </div>
                </div>

                {isCrypto ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <DetailField label="Network" value={w.network || "—"} />
                    <DetailField
                      label="Wallet address"
                      value={w.wallet_address || "—"}
                      mono
                      copyable
                    />
                  </div>
                ) : w.ifsc === "MOBILE-PK" ? (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <DetailField label="Wallet" value={w.bank_name} />
                    <DetailField label="Holder" value={w.account_holder} />
                    <DetailField label="Phone" value={w.account_number} mono copyable />
                  </div>
                ) : w.ifsc === "IBAN-PK" ? (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <DetailField label="Bank" value={w.bank_name} />
                    <DetailField label="Holder" value={w.account_holder} />
                    <DetailField label="IBAN" value={w.account_number} mono copyable />
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <DetailField label="Bank" value={w.bank_name} />
                    <DetailField label="Holder" value={w.account_holder} />
                    <DetailField label="Account" value={w.account_number} mono copyable />
                    <DetailField label="IFSC" value={w.ifsc} mono />
                  </div>
                )}

                {w.note && (
                  <div className="mt-3 text-xs text-gray-400 bg-bg-raised border border-border rounded-lg p-3">
                    <span className="text-gray-500">Note:</span> {w.note}
                  </div>
                )}
                {w.status === "pending" && (
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      disabled={busy === w.id}
                      onClick={() => act(w.id, "approve")}
                      className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-medium disabled:opacity-50"
                    >
                      {busy === w.id ? "..." : "Approve"}
                    </button>
                    <button
                      disabled={busy === w.id}
                      onClick={() => act(w.id, "reject")}
                      className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-red-500/10 hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
                    >
                      Reject & refund
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="px-5 py-3 border-t border-border flex items-center justify-between text-xs text-gray-500">
          <span>
            Page {page} of {pages} &middot; {total} total
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded bg-bg-raised border border-border hover:bg-bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
            >
              &larr; Prev
            </button>
            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="px-2.5 py-1 rounded bg-bg-raised border border-border hover:bg-bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: AdminWithdrawal["status"] }) {
  const cfg = {
    pending: {
      cls: "bg-gold/15 text-gold border-gold/30",
      label: "Pending",
    },
    approved: {
      cls: "bg-accent/15 text-accent border-accent/30",
      label: "Approved",
    },
    rejected: {
      cls: "bg-red-500/10 text-red-400 border-red-500/30",
      label: "Rejected",
    },
  }[status];
  return (
    <div
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-semibold border ${cfg.cls} mt-1`}
    >
      {cfg.label}
    </div>
  );
}

function DetailField({
  label,
  value,
  mono,
  copyable,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copyable?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-0.5">
        {label}
      </div>
      <div
        className={`text-gray-200 break-all ${mono ? "font-mono text-[11px]" : ""} ${
          copyable ? "cursor-pointer hover:text-accent transition-colors" : ""
        }`}
        onClick={
          copyable
            ? () => {
                navigator.clipboard?.writeText(value).catch(() => {});
              }
            : undefined
        }
        title={copyable ? "Click to copy" : undefined}
      >
        {value}
      </div>
    </div>
  );
}

function FilterBtn({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 text-xs rounded-md transition-colors ${
        active ? "bg-accent text-white" : "text-gray-400 hover:text-gray-200"
      }`}
    >
      {label}
    </button>
  );
}
