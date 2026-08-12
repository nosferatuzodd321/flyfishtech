"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { formatDate, formatUsd } from "@/lib/format";

type UserInfo = {
  id: number;
  name: string;
  email: string;
  balance: number;
  created_at: string;
  last_ip: string | null;
  invitation_code: string | null;
  is_blocked: number;
  blocked_at: string | null;
};

type Trade = {
  id: number;
  coin: string;
  amount: number;
  status: "ongoing" | "closed";
  multiplier: number | null;
  payout: number | null;
  started_at: string;
  closed_at: string | null;
  side: "long" | "short" | null;
  leverage: number | null;
  entry_price: number | null;
  exit_price: number | null;
};

export default function UserDetailPanel({
  userId,
  onClose,
  onChanged,
}: {
  userId: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(false);
  const [balanceInput, setBalanceInput] = useState("");
  const [savingBalance, setSavingBalance] = useState(false);
  const [accountBlocked, setAccountBlocked] = useState(false);
  const [ipBlocked, setIpBlocked] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const { show } = useToast();

  const load = useCallback(async () => {
    if (userId == null) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      if (res.ok) {
        const d = await res.json();
        setUser(d.user);
        setTrades(d.trades);
        setBalanceInput(String(d.user.balance));
        setAccountBlocked(!!d.accountBlocked);
        setIpBlocked(!!d.ipBlocked);
      }
    } catch {
      show("Couldn't load user. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [userId, show]);

  async function performBlockAction(
    action: "block" | "unblock" | "block_ip" | "unblock_ip",
    confirmMsg?: string,
  ) {
    if (!user || blockBusy) return;
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBlockBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(d.error || "Action failed", "error");
        return;
      }
      const msg =
        action === "block"
          ? d.blockedIp
            ? `Account suspended · IP ${d.blockedIp} blocked.`
            : "Account suspended."
          : action === "unblock"
            ? "User restored."
            : action === "block_ip"
              ? `IP ${d.blockedIp} blocked.`
              : "IP unblocked.";
      show(msg, "success");
      await load();
    } catch {
      show("Network error. Please try again.", "error");
    } finally {
      setBlockBusy(false);
    }
  }

  // Top-level toggle: block / unblock the whole account (and the IP).
  async function toggleAccountBlock() {
    if (accountBlocked) {
      await performBlockAction("unblock");
      return;
    }
    await performBlockAction(
      "block",
      `Block this user? They will not be able to log in from any IP. Their last known IP (${user?.last_ip ?? "unknown"}) will also be denied access to the site.`,
    );
  }

  // Secondary toggle: just the IP, without touching the account flag.
  async function toggleIpBlock() {
    if (ipBlocked) {
      await performBlockAction("unblock_ip");
      return;
    }
    await performBlockAction(
      "block_ip",
      `Block this user's last known IP (${user?.last_ip ?? "unknown"})? Their account will still be able to log in from a different network.`,
    );
  }

  useEffect(() => {
    if (userId != null) load();
    else {
      setUser(null);
      setTrades([]);
    }
  }, [userId, load]);

  async function updateBalance() {
    if (!user) return;
    const val = Number(balanceInput);
    if (!Number.isFinite(val) || val < 0) {
      show("Invalid balance", "error");
      return;
    }
    setSavingBalance(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ balance: val }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        show(d.error || "Update failed", "error");
        return;
      }
      show("Balance updated", "success");
      await load();
      onChanged();
    } catch {
      show("Network error. Please try again.", "error");
    } finally {
      setSavingBalance(false);
    }
  }

  const active = trades.filter((t) => t.status === "ongoing");
  const closed = trades.filter((t) => t.status === "closed");

  return (
    <Modal
      open={userId != null}
      onClose={onClose}
      title={user ? user.name : "User"}
      widthClass="max-w-2xl"
    >
      {loading || !user ? (
        <div className="py-10 text-center text-sm text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-bg-raised border border-border">
              <div className="text-xs text-gray-500 uppercase tracking-wider">
                Email
              </div>
              <div className="text-sm break-all">{user.email}</div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div className="text-gray-500 uppercase tracking-wider">
                    Last IP
                  </div>
                  <div className="text-gray-300 font-mono">
                    {user.last_ip ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500 uppercase tracking-wider">
                    Invite code
                  </div>
                  <div className="text-gray-300 font-mono">
                    {user.invitation_code ?? "—"}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-bg-raised border border-border flex flex-col">
              <div className="text-xs text-gray-500 uppercase tracking-wider">
                Current Balance
              </div>
              <div className="text-xl font-semibold mb-2">
                {formatUsd(user.balance)}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {accountBlocked ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-semibold border bg-red-500/15 text-red-400 border-red-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Account suspended
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-semibold border bg-accent/15 text-accent border-accent/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    Active
                  </span>
                )}
                {ipBlocked && (
                  <span
                    title={user.last_ip ?? undefined}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-semibold border bg-red-500/10 text-red-300 border-red-500/30"
                  >
                    IP blocked
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={toggleAccountBlock}
                  disabled={blockBusy}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors disabled:opacity-50 ${
                    accountBlocked
                      ? "bg-bg border-border hover:bg-bg-hover text-gray-200"
                      : "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/15"
                  }`}
                >
                  {blockBusy
                    ? "..."
                    : accountBlocked
                      ? "Unblock account"
                      : "Block account"}
                </button>
                <button
                  onClick={toggleIpBlock}
                  disabled={blockBusy || (!ipBlocked && !user.last_ip)}
                  title={
                    !ipBlocked && !user.last_ip
                      ? "No IP recorded for this user yet."
                      : undefined
                  }
                  className="text-[11px] px-3 py-1 rounded-lg bg-bg border border-border hover:bg-bg-hover text-gray-300 disabled:opacity-50"
                >
                  {ipBlocked ? "Unblock IP only" : "Block IP only"}
                </button>
              </div>
            </div>
          </div>

          <section>
            <SectionHeader title="Adjust Balance" />
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(e.target.value)}
                  className="w-full bg-bg-raised border border-border rounded-lg pl-7 pr-3 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
              <button
                onClick={updateBalance}
                disabled={savingBalance}
                className="px-4 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-medium"
              >
                {savingBalance ? "Saving..." : "Update Balance"}
              </button>
            </div>
          </section>

          <section>
            <SectionHeader
              title="Active Trades"
              count={active.length}
            />
            {active.length === 0 ? (
              <EmptyBox text="No active trades." />
            ) : (
              <div className="space-y-2">
                {active.map((t) => (
                  <ActiveTradeRow
                    key={t.id}
                    trade={t}
                    onClosed={async () => {
                      await load();
                      onChanged();
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeader title="Closed Trades" count={closed.length} />
            {closed.length === 0 ? (
              <EmptyBox text="No closed trades yet." />
            ) : (
              <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
                {closed.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-4 py-3 text-sm bg-bg-raised"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{t.coin}</span>
                      <span className="text-gray-400">
                        {formatUsd(t.amount)} @{" "}
                        {((t.multiplier ?? 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        {formatUsd(t.payout ?? 0)}
                      </div>
                      <div
                        className={`text-xs ${
                          (t.payout ?? 0) - t.amount >= 0
                            ? "text-accent"
                            : "text-red-400"
                        }`}
                      >
                        {(t.payout ?? 0) - t.amount >= 0 ? "+" : ""}
                        {(((t.multiplier ?? 1) - 1) * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-500">
                        {t.closed_at ? formatDate(t.closed_at) : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}

function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <div className="flex items-baseline gap-2 mb-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {count != null && (
        <span className="text-xs text-gray-500">({count})</span>
      )}
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="text-sm text-gray-500 border border-border rounded-xl px-4 py-5 text-center">
      {text}
    </div>
  );
}

function ActiveTradeRow({
  trade,
  onClosed,
}: {
  trade: Trade;
  onClosed: () => void;
}) {
  const [pct, setPct] = useState("150");
  const [submitting, setSubmitting] = useState(false);
  const { show } = useToast();

  const pctNum = Number(pct);
  const pctValid = Number.isFinite(pctNum) && pctNum >= 0;
  const projectedPayout = pctValid ? (trade.amount * pctNum) / 100 : 0;
  const projectedDelta = projectedPayout - trade.amount;
  const projectedPct = pctValid ? pctNum - 100 : 0;

  async function finish() {
    if (!pctValid) {
      show("Invalid percentage", "error");
      return;
    }
    const multiplier = pctNum / 100;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/trades/${trade.id}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ multiplier }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        show(d.error || "Failed to close trade", "error");
        return;
      }
      const d = await res.json();
      show(`Trade closed — payout ${formatUsd(d.payout)}`, "success");
      onClosed();
    } catch {
      show("Network error. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="p-3 rounded-xl border border-border bg-bg-raised">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">{trade.coin}</span>
            <span className="text-gray-400">·</span>
            <span className="text-gray-200">{formatUsd(trade.amount)}</span>
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            Started {formatDate(trade.started_at)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="number"
              min="0"
              step="1"
              value={pct}
              onChange={(e) => setPct(e.target.value)}
              className="w-24 bg-bg border border-border rounded-lg pl-3 pr-7 py-2 text-sm font-mono focus:outline-none focus:border-accent"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">
              %
            </span>
          </div>
          <button
            onClick={finish}
            disabled={submitting || !pctValid}
            className="px-3 py-2 rounded-lg bg-gold/15 text-gold border border-gold/30 text-xs font-semibold hover:bg-gold/25 disabled:opacity-50"
          >
            {submitting ? "..." : "Finish Trade"}
          </button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
        <span>
          Payout{" "}
          <span className="text-gray-300 font-medium">
            {formatUsd(projectedPayout)}
          </span>
        </span>
        <span>
          P/L{" "}
          <span
            className={
              projectedDelta >= 0 ? "text-accent font-medium" : "text-red-400 font-medium"
            }
          >
            {projectedDelta >= 0 ? "+" : ""}
            {formatUsd(projectedDelta)} ({projectedPct >= 0 ? "+" : ""}
            {projectedPct.toFixed(0)}%)
          </span>
        </span>
        <span className="text-gray-600">
          70% = -30% loss · 100% = break even · 150% = +50% profit
        </span>
      </div>
    </div>
  );
}
