"use client";

import { useState } from "react";
import { useToast } from "./Toast";

export default function AccountClient() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const { show } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !next) {
      show("Please fill in all fields", "error");
      return;
    }
    if (next.length < 6) {
      show("New password must be at least 6 characters", "error");
      return;
    }
    if (next !== confirm) {
      show("New passwords don't match", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(data.error || "Failed to update password", "error");
        return;
      }
      show("Password updated", "success");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch {
      show("Network error. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
      <div className="px-6 py-5 border-b border-border">
        <div className="font-medium">Change password</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Minimum 6 characters. You'll stay signed in on this device.
        </div>
      </div>
      <form onSubmit={submit} className="p-6 space-y-4">
        <Field
          label="Current password"
          type="password"
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
        <Field
          label="New password"
          type="password"
          value={next}
          onChange={setNext}
          autoComplete="new-password"
        />
        <Field
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
          >
            {saving ? "Saving..." : "Update password"}
          </button>
        </div>
      </form>
    </section>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-300 mb-1.5 block">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm text-gray-100 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
    </label>
  );
}
