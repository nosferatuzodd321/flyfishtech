"use client";

import { useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";

export default function CreateUserModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { show } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [balance, setBalance] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  function reset() {
    setName("");
    setEmail("");
    setPassword("");
    setWithdrawPassword("");
    setBalance("0");
    setError(null);
    setCreated(null);
  }

  function close() {
    if (submitting) return;
    reset();
    onClose();
  }

  function generatePassword() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let out = "";
    for (let i = 0; i < 10; i++) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    setPassword(out);
  }

  async function submit() {
    setError(null);
    if (!name.trim() || !email.trim() || !password) {
      setError("Name, email, and password are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          withdrawPassword: withdrawPassword || password,
          balance: Number(balance) || 0,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Failed to create user");
        setSubmitting(false);
        return;
      }
      // Keep the credentials on screen so the admin can copy them.
      setCreated({ email: email.trim().toLowerCase(), password });
      show("User account created.", "success");
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyCreds() {
    if (!created) return;
    const text = `Email: ${created.email}\nPassword: ${created.password}`;
    try {
      await navigator.clipboard.writeText(text);
      show("Credentials copied to clipboard", "success");
    } catch {
      show("Unable to copy — please copy manually", "error");
    }
  }

  function done() {
    reset();
    onCreated();
  }

  return (
    <Modal open={open} onClose={close} title="Create user account" widthClass="max-w-md">
      {created ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-accent/40 bg-accent/10 p-4">
            <div className="text-sm font-medium text-accent mb-2">
              Account created
            </div>
            <div className="text-xs text-gray-400 mb-3">
              Share these credentials with the user. They won&apos;t be shown again.
            </div>
            <div className="space-y-2 text-sm font-mono">
              <div className="flex items-center justify-between gap-2 bg-bg-raised px-3 py-2 rounded border border-border">
                <span className="text-gray-400 text-xs">Email</span>
                <span className="text-gray-100 truncate">{created.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2 bg-bg-raised px-3 py-2 rounded border border-border">
                <span className="text-gray-400 text-xs">Password</span>
                <span className="text-gray-100 truncate">{created.password}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyCreds}
              className="flex-1 bg-bg-raised hover:bg-bg-hover border border-border text-gray-200 font-medium rounded-lg py-2.5 text-sm"
            >
              Copy credentials
            </button>
            <button
              type="button"
              onClick={done}
              className="flex-1 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg py-2.5 text-sm"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          <Field
            label="Full name"
            value={name}
            onChange={setName}
            placeholder="Jane Doe"
          />
          <Field
            label="Email"
            value={email}
            onChange={setEmail}
            placeholder="user@example.com"
            type="email"
          />
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-400">Login password</span>
              <button
                type="button"
                onClick={generatePassword}
                className="text-[11px] text-accent hover:underline"
              >
                Generate
              </button>
            </div>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm font-mono text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>
          <Field
            label="Withdrawal password (optional — defaults to login password)"
            value={withdrawPassword}
            onChange={setWithdrawPassword}
            placeholder="Leave blank to use login password"
            type="text"
            mono
          />
          <Field
            label="Starting balance (USD)"
            value={balance}
            onChange={(v) => setBalance(v.replace(/[^\d.]/g, ""))}
            placeholder="0.00"
            mono
          />

          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg py-3 transition-colors"
          >
            {submitting ? "Creating..." : "Create account"}
          </button>
        </div>
      )}
    </Modal>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  mono?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-gray-400 mb-1 block">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent ${
          mono ? "font-mono" : ""
        }`}
      />
    </label>
  );
}
