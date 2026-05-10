"use client";

import { useState } from "react";
import { useToast } from "./Toast";

type ApiKey = { id: string; name: string; prefix: string; created: string };

type Session = {
  id: string;
  icon: "desktop" | "mobile";
  device: string;
  meta: string;
  current?: boolean;
};

export default function AccountSections() {
  const { show } = useToast();

  const [twoFa, setTwoFa] = useState({
    totp: false,
    sms: false,
    backup: false,
  });
  const [notifs, setNotifs] = useState({
    tradeClosed: true,
    adminReplied: true,
    marketAlerts: false,
    productUpdates: false,
  });
  const [sessions, setSessions] = useState<Session[]>([
    {
      id: "current",
      icon: "desktop",
      device: "This device",
      meta: "Current session · just now",
      current: true,
    },
    {
      id: "iphone",
      icon: "mobile",
      device: "iPhone · Safari",
      meta: "Last active 2 days ago · New York, US",
    },
  ]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [connections, setConnections] = useState<Record<string, boolean>>({
    Google: false,
    Apple: false,
    MetaMask: false,
  });

  function generateKey() {
    const id = Math.random().toString(36).slice(2, 10);
    const prefix = `fft_live_${Math.random().toString(36).slice(2, 10)}`;
    const now = new Date();
    const created = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setApiKeys((k) => [
      { id, name: `Key ${k.length + 1}`, prefix, created },
      ...k,
    ]);
    show("API key generated — copy it now, you won't see it again.", "success");
  }

  function revokeKey(id: string) {
    setApiKeys((k) => k.filter((x) => x.id !== id));
    show("API key revoked.", "success");
  }

  function revokeSession(id: string) {
    setSessions((s) => s.filter((x) => x.id !== id));
    show("Session revoked.", "success");
  }

  function toggleConnection(provider: string) {
    setConnections((c) => {
      const next = { ...c, [provider]: !c[provider] };
      show(
        next[provider]
          ? `${provider} connected.`
          : `${provider} disconnected.`,
        "success",
      );
      return next;
    });
  }

  return (
    <>
      {/* Two-factor authentication */}
      <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-border flex items-center justify-between">
          <div>
            <div className="font-medium">Two-factor authentication</div>
            <div className="text-xs text-gray-500 mt-0.5">
              Add an extra layer of security to your account.
            </div>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <Toggle
            label="Authenticator app (TOTP)"
            sub="Use Google Authenticator, Authy, or 1Password."
            value={twoFa.totp}
            onChange={(v) => {
              setTwoFa((t) => ({ ...t, totp: v }));
              show(v ? "TOTP enabled" : "TOTP disabled", "success");
            }}
          />
          <Toggle
            label="SMS verification"
            sub="Receive a one-time code by text message."
            value={twoFa.sms}
            onChange={(v) => {
              setTwoFa((t) => ({ ...t, sms: v }));
              show(v ? "SMS 2FA enabled" : "SMS 2FA disabled", "success");
            }}
          />
          <Toggle
            label="Backup codes"
            sub="10 single-use codes for recovery."
            value={twoFa.backup}
            onChange={(v) => {
              setTwoFa((t) => ({ ...t, backup: v }));
              show(
                v ? "Backup codes generated" : "Backup codes disabled",
                "success",
              );
            }}
          />
        </div>
      </section>

      {/* Active sessions */}
      <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-border">
          <div className="font-medium">Active sessions</div>
          <div className="text-xs text-gray-500 mt-0.5">
            Devices currently signed into your account.
          </div>
        </div>
        <div className="divide-y divide-border/60">
          {sessions.map((s) => (
            <DeviceRow
              key={s.id}
              icon={s.icon}
              device={s.device}
              meta={s.meta}
              current={s.current}
              onRevoke={s.current ? undefined : () => revokeSession(s.id)}
            />
          ))}
          {sessions.length === 1 && (
            <div className="px-6 py-4 text-[11px] text-gray-500 text-center">
              No other active sessions.
            </div>
          )}
        </div>
      </section>

      {/* API keys */}
      <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-border flex items-center justify-between">
          <div>
            <div className="font-medium">API keys</div>
            <div className="text-xs text-gray-500 mt-0.5">
              Programmatic access for your own bots and integrations.
            </div>
          </div>
          <button
            onClick={generateKey}
            className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-medium transition-colors"
          >
            Generate key
          </button>
        </div>
        {apiKeys.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-10 h-10 mx-auto text-gray-600 mb-2"
            >
              <path
                d="M15 7a4 4 0 0 1 0 8h-2v-2h2a2 2 0 1 0 0-4h-2V7h2zM9 7h2v2H9a2 2 0 1 0 0 4h2v2H9a4 4 0 1 1 0-8z"
                fill="currentColor"
              />
            </svg>
            No API keys yet.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {apiKeys.map((k) => (
              <div
                key={k.id}
                className="px-6 py-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">{k.name}</div>
                  <div className="text-[11px] text-gray-500 font-mono truncate">
                    {k.prefix}••••••••••••
                  </div>
                  <div className="text-[10px] text-gray-500 mt-0.5">
                    Created {k.created}
                  </div>
                </div>
                <button
                  onClick={() => revokeKey(k.id)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 shrink-0"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Notification preferences */}
      <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-border">
          <div className="font-medium">Notification preferences</div>
          <div className="text-xs text-gray-500 mt-0.5">
            Choose what we send you and how.
          </div>
        </div>
        <div className="p-6 space-y-4">
          <Toggle
            label="Trade closed"
            sub="Email me when a trade is settled."
            value={notifs.tradeClosed}
            onChange={(v) => setNotifs((n) => ({ ...n, tradeClosed: v }))}
          />
          <Toggle
            label="Admin replied"
            sub="Email me when support responds."
            value={notifs.adminReplied}
            onChange={(v) => setNotifs((n) => ({ ...n, adminReplied: v }))}
          />
          <Toggle
            label="Market alerts"
            sub="Weekly digest of top movers."
            value={notifs.marketAlerts}
            onChange={(v) => setNotifs((n) => ({ ...n, marketAlerts: v }))}
          />
          <Toggle
            label="Product updates"
            sub="New features and improvements."
            value={notifs.productUpdates}
            onChange={(v) => setNotifs((n) => ({ ...n, productUpdates: v }))}
          />
        </div>
      </section>

      {/* Connected accounts */}
      <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-border">
          <div className="font-medium">Connected accounts</div>
          <div className="text-xs text-gray-500 mt-0.5">
            Link external wallets and identity providers.
          </div>
        </div>
        <div className="divide-y divide-border/60">
          {(["Google", "Apple", "MetaMask"] as const).map((p) => (
            <ConnectionRow
              key={p}
              provider={p}
              sub={p === "MetaMask" ? "External wallet" : "OAuth sign-in"}
              connected={connections[p]}
              onToggle={() => toggleConnection(p)}
            />
          ))}
        </div>
      </section>

      <section className="gradient-border rounded-2xl bg-bg-card p-6">
        <div className="font-medium mb-1">Danger zone</div>
        <div className="text-xs text-gray-500 mb-4">
          For account deletion requests, please contact support.
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/contact"
            className="inline-block text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 border border-red-500/30 hover:bg-red-500/20"
          >
            Open support
          </a>
          <button
            onClick={() =>
              show(
                "Account closure request opened — we'll email you to confirm.",
                "success",
              )
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover text-gray-200"
          >
            Close account
          </button>
        </div>
      </section>
    </>
  );
}

function Toggle({
  label,
  sub,
  value,
  onChange,
}: {
  label: string;
  sub: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">
          {sub}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
          value ? "bg-accent" : "bg-bg-raised border border-border"
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function DeviceRow({
  icon,
  device,
  meta,
  current,
  onRevoke,
}: {
  icon: "desktop" | "mobile";
  device: string;
  meta: string;
  current?: boolean;
  onRevoke?: () => void;
}) {
  return (
    <div className="px-6 py-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-bg-raised border border-border flex items-center justify-center text-gray-400 shrink-0">
          {icon === "desktop" ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
              <rect
                x="3"
                y="4"
                width="18"
                height="12"
                rx="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M8 20h8M12 16v4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
              <rect
                x="7"
                y="2"
                width="10"
                height="20"
                rx="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M11 18h2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium flex items-center gap-2">
            {device}
            {current && (
              <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/30">
                Active
              </span>
            )}
          </div>
          <div className="text-[11px] text-gray-500 truncate">{meta}</div>
        </div>
      </div>
      {onRevoke ? (
        <button
          onClick={onRevoke}
          className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover text-gray-200 shrink-0"
        >
          Revoke
        </button>
      ) : (
        <span className="text-[11px] text-gray-500 shrink-0">This session</span>
      )}
    </div>
  );
}

function ConnectionRow({
  provider,
  sub,
  connected,
  onToggle,
}: {
  provider: string;
  sub: string;
  connected: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="px-6 py-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-bg-raised border border-border flex items-center justify-center text-xs font-semibold text-gray-300">
          {provider.charAt(0)}
        </div>
        <div>
          <div className="text-sm font-medium flex items-center gap-2">
            {provider}
            {connected && (
              <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/30">
                Connected
              </span>
            )}
          </div>
          <div className="text-[11px] text-gray-500">{sub}</div>
        </div>
      </div>
      <button
        onClick={onToggle}
        className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
          connected
            ? "bg-bg-raised border border-border hover:bg-bg-hover text-gray-200"
            : "bg-accent hover:bg-accent-hover text-white font-medium"
        }`}
      >
        {connected ? "Disconnect" : "Connect"}
      </button>
    </div>
  );
}
