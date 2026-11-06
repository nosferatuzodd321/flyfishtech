"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import MiniChart from "@/components/feature/MiniChart";

export default function ReferView({ userName }: { userName: string }) {
  const { show } = useToast();
  const code = `FFT-${userName
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X")}${(userName.length * 7).toString(36).toUpperCase().slice(-3)}`;

  const link =
    typeof window !== "undefined"
      ? `${window.location.origin}/register?ref=${code}`
      : `/register?ref=${code}`;

  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  async function copy(what: "code" | "link") {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : link);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
      show("Copied to clipboard", "success");
    } catch {
      show("Unable to copy — please copy manually", "error");
    }
  }

  async function share() {
    const data = {
      title: "Join me on Tradestokes",
      text: `Use my code ${code} to get $5 when you join Tradestokes.`,
      url: link,
    };
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        // user dismissed share sheet
      }
    }
    copy("link");
  }

  const stats = [
    { label: "Friends joined", value: "0" },
    { label: "Friends trading", value: "0" },
    { label: "Earned", value: "$0.00" },
  ];

  const tiers = [
    { name: "Starter", invites: 0, perks: "$10 per qualifying friend" },
    { name: "Booster", invites: 5, perks: "+$2 per friend, priority support" },
    { name: "Champion", invites: 20, perks: "+$5 per friend, free withdrawals" },
    { name: "Ambassador", invites: 50, perks: "Custom landing page, 1:1 calls" },
  ];

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="space-y-6">
        <div className="gradient-border rounded-2xl bg-gradient-to-br from-bg-card via-bg-card to-[#0f1b26] p-5 sm:p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.18),transparent_60%)]" />
          <div className="relative">
            <div className="text-xs uppercase tracking-wider text-gray-400 mb-1">
              Your referral code
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-3xl sm:text-4xl font-semibold font-mono tracking-tight text-gold">
                {code}
              </div>
              <button
                type="button"
                onClick={() => copy("code")}
                className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover"
              >
                {copied === "code" ? "Copied" : "Copy code"}
              </button>
              <button
                type="button"
                onClick={share}
                className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white"
              >
                Share
              </button>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
              <span className="font-mono bg-bg-raised border border-border rounded px-2 py-1 truncate">
                {link}
              </span>
              <button
                type="button"
                onClick={() => copy("link")}
                className="shrink-0 text-accent hover:underline"
              >
                {copied === "link" ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl bg-bg-card border border-border p-4"
            >
              <div className="text-[11px] uppercase tracking-wider text-gray-500 mb-1">
                {s.label}
              </div>
              <div className="text-xl font-semibold">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="gradient-border rounded-2xl bg-bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-sm font-medium">Earnings — last 30 days</div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Build a streak by inviting weekly
              </div>
            </div>
            <div className="text-xs px-2 py-0.5 rounded bg-accent/15 text-accent">
              $0 / week
            </div>
          </div>
          <MiniChart seed={userName.length * 11 + 3} />
        </div>

        <div className="rounded-2xl bg-bg-card border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <div className="text-sm font-medium">Tier rewards</div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              Unlock more as friends join
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                <th className="px-5 py-2.5 font-medium">Tier</th>
                <th className="px-5 py-2.5 font-medium">Invites</th>
                <th className="px-5 py-2.5 font-medium">Perks</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((t, i) => (
                <tr
                  key={t.name}
                  className={`border-b border-border/60 last:border-0 ${
                    i === 0 ? "bg-accent/5" : ""
                  }`}
                >
                  <td className="px-5 py-3 font-medium">
                    {t.name}
                    {i === 0 && (
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-accent">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 font-mono text-gray-400">
                    {t.invites}+
                  </td>
                  <td className="px-5 py-3 text-gray-400">{t.perks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-bg-card border border-border p-5">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-3">
            How it works
          </div>
          <ol className="space-y-3 text-sm text-gray-300">
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-accent/15 text-accent text-xs font-semibold flex items-center justify-center">
                1
              </span>
              <span>Share your code or referral link.</span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-accent/15 text-accent text-xs font-semibold flex items-center justify-center">
                2
              </span>
              <span>Friend signs up using your code and gets $5 instantly.</span>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-accent/15 text-accent text-xs font-semibold flex items-center justify-center">
                3
              </span>
              <span>
                When they fund their first trade, you get $10 credited to your
                balance.
              </span>
            </li>
          </ol>
        </div>

        <div className="rounded-2xl bg-bg-card border border-border p-5 text-xs text-gray-400 leading-relaxed">
          Self-referrals don&apos;t qualify. Bonuses pay out when your invitee
          places their first non-refundable trade. We may withhold rewards if we
          detect abuse.
        </div>
      </div>
    </div>
  );
}
