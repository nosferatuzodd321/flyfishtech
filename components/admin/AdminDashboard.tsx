"use client";

import { useCallback, useEffect, useState } from "react";
import TopBar from "../TopBar";
import UsersTab from "./UsersTab";
import TradesTab from "./TradesTab";
import MessagesTab from "./MessagesTab";
import InvitationCodesTab from "./InvitationCodesTab";
import WithdrawalsTab from "./WithdrawalsTab";
import SettingsTab from "./SettingsTab";
import PushSubscribeButton from "../PushSubscribeButton";
import { formatUsd } from "@/lib/format";

type Tab =
  | "users"
  | "trades"
  | "messages"
  | "invitations"
  | "withdrawals"
  | "settings";

type Stats = {
  userCount: number;
  totalBalance: number;
  activeCount: number;
  activeVolume: number;
  closedCount: number;
  payoutsPaid: number;
  unreadThreads: number;
};

export default function AdminDashboard({ adminName }: { adminName: string }) {
  const [tab, setTab] = useState<Tab>("users");
  const [stats, setStats] = useState<Stats | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) {
        const d = await res.json();
        setStats(d);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadStats();
    const i = setInterval(loadStats, 10000);
    return () => clearInterval(i);
  }, [loadStats]);

  return (
    <div className="min-h-screen">
      <TopBar userName={adminName} badge="Admin" />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
            <p className="text-sm text-gray-400 mt-1">
              Manage users, trades, and support conversations.
            </p>
          </div>
          <PushSubscribeButton />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <StatCard
            label="Users"
            value={stats ? String(stats.userCount) : "—"}
            accent="accent"
          />
          <StatCard
            label="Total Balance Held"
            value={stats ? formatUsd(stats.totalBalance) : "—"}
            accent="gold"
          />
          <StatCard
            label="Active Trades"
            value={
              stats
                ? `${stats.activeCount} · ${formatUsd(stats.activeVolume)}`
                : "—"
            }
            accent="accent"
          />
          <StatCard
            label="Payouts Paid"
            value={
              stats
                ? `${formatUsd(stats.payoutsPaid)} · ${stats.closedCount} closed`
                : "—"
            }
            accent="gold"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-bg-card border border-border rounded-lg w-fit mb-6 flex-wrap">
          <TabBtn
            active={tab === "users"}
            onClick={() => setTab("users")}
            label="Users"
          />
          <TabBtn
            active={tab === "trades"}
            onClick={() => setTab("trades")}
            label="Trades"
            badge={stats?.activeCount ?? 0}
          />
          <TabBtn
            active={tab === "messages"}
            onClick={() => setTab("messages")}
            label="Messages"
            badge={stats?.unreadThreads ?? 0}
          />
          <TabBtn
            active={tab === "withdrawals"}
            onClick={() => setTab("withdrawals")}
            label="Withdrawals"
          />
          <TabBtn
            active={tab === "invitations"}
            onClick={() => setTab("invitations")}
            label="Invitations"
          />
          <TabBtn
            active={tab === "settings"}
            onClick={() => setTab("settings")}
            label="Settings"
          />
        </div>

        {tab === "users" ? (
          <UsersTab />
        ) : tab === "trades" ? (
          <TradesTab />
        ) : tab === "messages" ? (
          <MessagesTab onThreadsChanged={loadStats} />
        ) : tab === "withdrawals" ? (
          <WithdrawalsTab />
        ) : tab === "settings" ? (
          <SettingsTab />
        ) : (
          <InvitationCodesTab />
        )}
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "accent" | "gold";
}) {
  return (
    <div className="gradient-border rounded-xl bg-bg-card p-4">
      <div className="text-[11px] uppercase tracking-wider text-gray-500 mb-1">
        {label}
      </div>
      <div
        className={`text-lg font-semibold ${
          accent === "gold" ? "text-gold" : "text-gray-100"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
        active
          ? "bg-accent text-white"
          : "text-gray-400 hover:text-gray-200"
      }`}
    >
      {label}
      {badge != null && badge > 0 && (
        <span
          className={`ml-2 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold ${
            active
              ? "bg-white text-accent"
              : "bg-red-500 text-white"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
