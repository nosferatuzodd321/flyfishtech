"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import { useToast } from "../Toast";

type CodeRow = {
  code: string;
  label: string | null;
  created_at: string;
  usage_count: number;
};

export default function InvitationCodesTab() {
  const [codes, setCodes] = useState<CodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [count, setCount] = useState(1);
  const [label, setLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const { show } = useToast();

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/invitation-codes");
    if (res.ok) {
      const d = await res.json();
      setCodes(d.codes);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/invitation-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count, label: label.trim() || null }),
      });
      const d = await res.json();
      if (!res.ok) {
        show(d.error || "Failed to create codes", "error");
        return;
      }
      show(`Created ${d.created.length} invitation code${d.created.length === 1 ? "" : "s"}.`, "success");
      setLabel("");
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function remove(code: string) {
    if (!confirm(`Delete invitation code ${code}? Users who signed up with it are unaffected.`)) return;
    const res = await fetch(
      `/api/admin/invitation-codes?code=${encodeURIComponent(code)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      show("Invitation code deleted.", "success");
      await load();
    } else {
      const d = await res.json().catch(() => ({}));
      show(d.error || "Failed to delete", "error");
    }
  }

  function copy(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
      show(`Copied ${code} to clipboard.`, "success");
    }
  }

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <div className="font-medium">Invitation Codes</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Users must enter a valid code to register. Codes are reusable — the
          count column shows how many users signed up with each.
        </div>
      </div>

      <div className="p-5 border-b border-border grid gap-3 sm:grid-cols-[auto,1fr,auto]">
        <div>
          <label className="text-[11px] uppercase tracking-wider text-gray-500 block mb-1">
            Count
          </label>
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="w-20 bg-bg-raised border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wider text-gray-500 block mb-1">
            Label (optional)
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Twitter campaign, Ravi's friends"
            className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={create}
            disabled={creating}
            className="bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-2"
          >
            {creating ? "Creating..." : "Generate"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-gray-500 text-sm">Loading...</div>
      ) : codes.length === 0 ? (
        <div className="p-10 text-center text-gray-500 text-sm">
          No invitation codes yet. Generate one above.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Label</th>
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-5 py-3 font-medium text-right">Users</th>
                <th className="px-5 py-3 font-medium w-32" />
              </tr>
            </thead>
            <tbody>
              {codes.map((c) => (
                <tr
                  key={c.code}
                  className="border-b border-border/60 last:border-0 hover:bg-bg-hover/60 transition-colors"
                >
                  <td className="px-5 py-4 font-mono tracking-wider text-gray-100">
                    {c.code}
                  </td>
                  <td className="px-5 py-4 text-gray-400">{c.label || "—"}</td>
                  <td className="px-5 py-4 text-gray-500 text-xs">
                    {formatDate(c.created_at)}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span
                      className={`inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.usage_count > 0
                          ? "bg-accent/15 text-accent border border-accent/30"
                          : "bg-bg-raised text-gray-500 border border-border"
                      }`}
                    >
                      {c.usage_count}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => copy(c.code)}
                        className="text-xs px-2.5 py-1 rounded-md bg-bg-raised border border-border hover:bg-bg-hover"
                      >
                        Copy
                      </button>
                      <button
                        onClick={() => remove(c.code)}
                        className="text-xs px-2.5 py-1 rounded-md bg-bg-raised border border-border hover:bg-red-500/10 hover:border-red-500/40 hover:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
