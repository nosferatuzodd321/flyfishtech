"use client";

import { useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { INDIAN_BANKS } from "@/lib/indian-banks";
import { formatInr } from "@/lib/format";

export default function WithdrawModal({
  open,
  onClose,
  balance,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  balance: number;
  onSuccess?: () => void;
}) {
  const { show } = useToast();
  const OTHER = "__OTHER__";
  const [bankSelect, setBankSelect] = useState<string>(INDIAN_BANKS[0]);
  const [customBankName, setCustomBankName] = useState("");
  const bankName =
    bankSelect === OTHER ? customBankName.trim() : bankSelect;
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [amount, setAmount] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setBankSelect(INDIAN_BANKS[0]);
    setCustomBankName("");
    setAccountHolder("");
    setAccountNumber("");
    setConfirmAccount("");
    setIfsc("");
    setAmount("");
    setWithdrawPassword("");
    setError(null);
  }

  function close() {
    if (submitting) return;
    reset();
    onClose();
  }

  async function submit() {
    setError(null);
    if (bankSelect === OTHER && !customBankName.trim()) {
      setError("Please enter your bank name.");
      return;
    }
    if (accountNumber !== confirmAccount) {
      setError("Account numbers do not match.");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 100) {
      setError("Minimum withdrawal is ₹100.");
      return;
    }
    if (amt > balance) {
      setError(`Amount exceeds your balance (${formatInr(balance)}).`);
      return;
    }
    if (!withdrawPassword) {
      setError("Withdrawal password is required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amt,
          bankName,
          accountHolder: accountHolder.trim(),
          accountNumber: accountNumber.trim(),
          ifsc: ifsc.trim().toUpperCase(),
          withdrawPassword,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Withdrawal failed");
        setSubmitting(false);
        return;
      }
      show("Withdrawal request submitted. Funds typically clear in 24–48 hours.", "success");
      reset();
      onSuccess?.();
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Withdraw to bank account" widthClass="max-w-lg">
      <div className="space-y-3.5">
        <div className="rounded-lg border border-border bg-bg-raised px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-gray-500">Available balance</span>
          <span className="text-sm font-semibold text-gold">
            {formatInr(balance)}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-gray-400 mb-1 block">Bank</span>
            <select
              value={bankSelect}
              onChange={(e) => setBankSelect(e.target.value)}
              className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            >
              {INDIAN_BANKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value={OTHER}>Other (type your bank)</option>
            </select>
          </label>
          <Field
            label="Account holder name"
            value={accountHolder}
            onChange={setAccountHolder}
            placeholder="As on bank record"
          />
        </div>

        {bankSelect === OTHER && (
          <Field
            label="Bank name"
            value={customBankName}
            onChange={setCustomBankName}
            placeholder="e.g. Cosmos Co-op Bank"
          />
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <Field
            label="Account number"
            value={accountNumber}
            onChange={(v) => setAccountNumber(v.replace(/\D/g, ""))}
            placeholder="0123456789"
            mono
          />
          <Field
            label="Confirm account number"
            value={confirmAccount}
            onChange={(v) => setConfirmAccount(v.replace(/\D/g, ""))}
            placeholder="Re-type"
            mono
          />
        </div>

        <Field
          label="IFSC code"
          value={ifsc}
          onChange={(v) => setIfsc(v.toUpperCase())}
          placeholder="HDFC0001234"
          mono
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <Field
            label="Amount (INR)"
            value={amount}
            onChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
            placeholder="0.00"
            mono
          />
          <Field
            label="Withdrawal password"
            type="password"
            value={withdrawPassword}
            onChange={setWithdrawPassword}
            placeholder="••••••"
          />
        </div>

        <div className="flex items-start gap-2 text-xs text-gray-500 bg-bg-raised border border-border rounded-lg p-3">
          <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 mt-0.5 shrink-0 text-accent">
            <path
              d="M12 2L2 7l10 5 10-5-10-5z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M2 17l10 5 10-5M2 12l10 5 10-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            Withdrawals are processed in INR via NEFT/IMPS to the account above.
            Once submitted the amount is held; rejection refunds it instantly.
          </span>
        </div>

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
          {submitting ? "Submitting..." : "Request withdrawal"}
        </button>
      </div>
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
        className={`w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors ${
          mono ? "font-mono tracking-wider" : ""
        }`}
      />
    </label>
  );
}
