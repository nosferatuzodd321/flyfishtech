"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "../Toast";

type SiteSettings = {
  closed: boolean;
  closedMessage: string;
  closedAt: string | null;
};

export default function SettingsTab() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const { show } = useToast();

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/settings");
    if (res.ok) {
      const d: SiteSettings = await res.json();
      setSettings(d);
      setMessage(d.closedMessage);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function update(closed: boolean, msg?: string) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ closed, message: msg ?? message }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(d.error || "Update failed", "error");
        return;
      }
      setSettings(d);
      setMessage(d.closedMessage);
      show(
        closed
          ? "Site is now closed for users."
          : "Site is open for users.",
        "success",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="gradient-border rounded-2xl bg-bg-card p-10 text-center text-sm text-gray-500">
        Loading...
      </div>
    );
  }
  if (!settings) {
    return (
      <div className="gradient-border rounded-2xl bg-bg-card p-10 text-center text-sm text-gray-500">
        Could not load settings.
      </div>
    );
  }

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <div className="font-medium">Site availability</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Close the site to all non-admin users — useful for maintenance, an
          incident, or anything that should pause new trades and withdrawals.
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-4 p-4 rounded-xl border border-border bg-bg-raised">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="font-medium text-sm">
                {settings.closed ? "Site is closed" : "Site is open"}
              </div>
              {settings.closed ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 text-[10px] font-semibold uppercase tracking-wider">
                  Maintenance
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30 text-[10px] font-semibold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  Live
                </span>
              )}
            </div>
            <div className="text-xs text-gray-500 leading-relaxed">
              {settings.closed
                ? "Users see the closed page instead of the dashboard. New trades, withdrawals, and admin-restricted actions are blocked. Admins can still use the site."
                : "Users have normal access. Toggle this off to pause user activity."}
            </div>
            {settings.closedAt && (
              <div className="text-[10px] text-gray-500 mt-1.5 font-mono">
                Last toggled: {new Date(settings.closedAt).toLocaleString()}
              </div>
            )}
          </div>
          <button
            onClick={() => update(!settings.closed)}
            disabled={busy}
            className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
              settings.closed
                ? "bg-accent hover:bg-accent-hover text-white"
                : "bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/15"
            }`}
          >
            {busy
              ? "..."
              : settings.closed
                ? "Reopen site"
                : "Close site"}
          </button>
        </div>

        <div className="mt-5">
          <label className="block">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-gray-300">Closed-page message</span>
              <span className="text-[11px] text-gray-500">
                {message.length}/500
              </span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              rows={4}
              placeholder="What users see when the site is closed..."
              className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-y"
            />
          </label>
          <button
            onClick={() => update(settings.closed, message)}
            disabled={busy || message === settings.closedMessage}
            className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover text-gray-200 disabled:opacity-50"
          >
            Save message
          </button>
        </div>
      </div>
    </div>
  );
}
