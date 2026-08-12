"use client";

import { useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { INDIAN_BANKS } from "@/lib/indian-banks";
import {
  PAKISTANI_BANKS,
  PK_WALLET_LABEL,
  normalizePkMobile,
  type PkMobileWallet,
} from "@/lib/pakistani-banks";
import { formatInr } from "@/lib/format";

type Method = "bank" | "crypto";
type Country = "india" | "pakistan";
// Within Pakistan, the user picks a bank transfer or a mobile wallet.
type PkChannel = "bank" | PkMobileWallet;

const NETWORKS = [
  { value: "TRC20", label: "Tron (TRC20)", tag: "Recommended — low fees" },
  { value: "ERC20", label: "Ethereum (ERC20)", tag: "" },
  { value: "BEP20", label: "BSC (BEP20)", tag: "" },
  { value: "SOL", label: "Solana", tag: "" },
  { value: "POLYGON", label: "Polygon", tag: "" },
  { value: "ARBITRUM", label: "Arbitrum", tag: "" },
  { value: "TON", label: "TON", tag: "" },
];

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

  // Shared
  const [method, setMethod] = useState<Method>("bank");
  const [country, setCountry] = useState<Country>("india");
  const [amount, setAmount] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bank fields — India
  const [bankSelect, setBankSelect] = useState<string>(INDIAN_BANKS[0]);
  const [customBankName, setCustomBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [ifsc, setIfsc] = useState("");

  // Bank fields — Pakistan
  const [pkChannel, setPkChannel] = useState<PkChannel>("bank");
  const [pkBankSelect, setPkBankSelect] = useState<string>(PAKISTANI_BANKS[0]);
  const [pkCustomBankName, setPkCustomBankName] = useState("");
  const [pkAccountHolder, setPkAccountHolder] = useState("");
  const [pkIban, setPkIban] = useState("");
  const [pkConfirmIban, setPkConfirmIban] = useState("");

  // Mobile-wallet fields — Pakistan (EasyPaisa / JazzCash)
  const [pkWalletHolder, setPkWalletHolder] = useState("");
  const [pkWalletPhone, setPkWalletPhone] = useState("");

  const bankName =
    country === "pakistan"
      ? pkBankSelect === OTHER ? pkCustomBankName.trim() : pkBankSelect
      : bankSelect === OTHER ? customBankName.trim() : bankSelect;

  // Crypto fields
  const [walletAddress, setWalletAddress] = useState("");
  const [network, setNetwork] = useState("TRC20");

  function reset() {
    setMethod("bank");
    setCountry("india");
    setBankSelect(INDIAN_BANKS[0]);
    setCustomBankName("");
    setAccountHolder("");
    setAccountNumber("");
    setConfirmAccount("");
    setIfsc("");
    setPkChannel("bank");
    setPkBankSelect(PAKISTANI_BANKS[0]);
    setPkCustomBankName("");
    setPkAccountHolder("");
    setPkIban("");
    setPkConfirmIban("");
    setPkWalletHolder("");
    setPkWalletPhone("");
    setWalletAddress("");
    setNetwork("TRC20");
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

    if (method === "bank") {
      if (country === "india") {
        if (bankSelect === OTHER && !customBankName.trim()) {
          setError("Please enter your bank name.");
          return;
        }
        if (!accountHolder.trim()) {
          setError("Account holder name is required.");
          return;
        }
        if (accountNumber !== confirmAccount) {
          setError("Account numbers do not match.");
          return;
        }
        if (!ifsc.trim()) {
          setError("IFSC code is required.");
          return;
        }
      } else if (pkChannel === "bank") {
        if (pkBankSelect === OTHER && !pkCustomBankName.trim()) {
          setError("Please enter your bank name.");
          return;
        }
        if (!pkAccountHolder.trim()) {
          setError("Account holder name is required.");
          return;
        }
        const ibanNorm = pkIban.trim().toUpperCase();
        if (!ibanNorm) {
          setError("IBAN is required.");
          return;
        }
        if (pkIban.trim().toUpperCase() !== pkConfirmIban.trim().toUpperCase()) {
          setError("IBANs do not match.");
          return;
        }
        if (!/^PK\d{2}[A-Z]{4}\d{16}$/.test(ibanNorm)) {
          setError("Invalid IBAN format. Pakistani IBANs start with PK followed by 22 characters (e.g. PK36SCBL0000001123456702).");
          return;
        }
      } else {
        // EasyPaisa / JazzCash
        if (!pkWalletHolder.trim()) {
          setError("Account holder name is required.");
          return;
        }
        if (!normalizePkMobile(pkWalletPhone)) {
          setError(
            `Enter a valid ${PK_WALLET_LABEL[pkChannel]} mobile number (e.g. 0300 1234567).`,
          );
          return;
        }
      }
    } else {
      if (!walletAddress.trim()) {
        setError("Wallet address is required.");
        return;
      }
      if (walletAddress.trim().length < 10) {
        setError("Invalid wallet address.");
        return;
      }
    }

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid amount greater than 0.");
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
      const payload: Record<string, unknown> = {
        method,
        amount: amt,
        withdrawPassword,
      };

      if (method === "bank") {
        payload.country = country;
        if (country === "india") {
          payload.bankName = bankName;
          payload.accountHolder = accountHolder.trim();
          payload.accountNumber = accountNumber.trim();
          payload.ifsc = ifsc.trim().toUpperCase();
        } else if (pkChannel === "bank") {
          payload.bankName = bankName;
          payload.accountHolder = pkAccountHolder.trim();
          payload.iban = pkIban.trim().toUpperCase();
        } else {
          // EasyPaisa / JazzCash mobile wallet
          payload.channel = pkChannel;
          payload.accountHolder = pkWalletHolder.trim();
          payload.phone = normalizePkMobile(pkWalletPhone);
        }
      } else {
        payload.walletAddress = walletAddress.trim();
        payload.network = network;
      }

      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Withdrawal failed");
        setSubmitting(false);
        return;
      }
      show(
        method === "bank"
          ? "Withdrawal request submitted. Funds typically clear in 24–48 hours."
          : "Crypto withdrawal request submitted. It will be processed shortly.",
        "success",
      );
      reset();
      onSuccess?.();
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  const title =
    method === "crypto"
      ? "Withdraw via crypto (USDT)"
      : country === "pakistan" && pkChannel !== "bank"
        ? `Withdraw to ${PK_WALLET_LABEL[pkChannel]}`
        : "Withdraw to bank account";

  return (
    <Modal open={open} onClose={close} title={title} widthClass="max-w-lg">
      <div className="space-y-3.5">
        {/* ── Method toggle ─────────────────────────────────── */}
        <div className="flex items-center gap-1 p-1 bg-bg-raised border border-border rounded-lg">
          <MethodBtn
            active={method === "bank"}
            onClick={() => setMethod("bank")}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            label="Bank Transfer"
          />
          <MethodBtn
            active={method === "crypto"}
            onClick={() => setMethod("crypto")}
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path d="M9.5 2v2M14.5 2v2M9.5 20v2M14.5 20v2M2 9.5h2M2 14.5h2M20 9.5h2M20 14.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <rect x="6" y="6" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 12h6M12 9v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            }
            label="Crypto / USDT"
          />
        </div>

        {/* ── Balance display ───────────────────────────────── */}
        <div className="rounded-lg border border-border bg-bg-raised px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-gray-500">Available balance</span>
          <span className="text-sm font-semibold text-gold">
            {formatInr(balance)}
          </span>
        </div>

        {method === "bank" ? (
          <>
            {/* ── Country toggle ───────────────────────────────── */}
            <div className="flex items-center gap-1 p-1 bg-bg-raised border border-border rounded-lg">
              <CountryBtn
                active={country === "india"}
                onClick={() => setCountry("india")}
                flag="🇮🇳"
                label="India"
                currency="INR"
              />
              <CountryBtn
                active={country === "pakistan"}
                onClick={() => setCountry("pakistan")}
                flag="🇵🇰"
                label="Pakistan"
                currency="PKR"
              />
            </div>

            {country === "india" ? (
              <>
                {/* ── India bank fields ─────────────────────────── */}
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
              </>
            ) : (
              <>
                {/* ── Pakistan channel sub-tabs ─────────────────── */}
                <div className="flex items-center gap-1 p-1 bg-bg-raised border border-border rounded-lg">
                  <ChannelBtn
                    active={pkChannel === "bank"}
                    onClick={() => setPkChannel("bank")}
                    label="Bank"
                  />
                  <ChannelBtn
                    active={pkChannel === "easypaisa"}
                    onClick={() => setPkChannel("easypaisa")}
                    label="EasyPaisa"
                  />
                  <ChannelBtn
                    active={pkChannel === "jazzcash"}
                    onClick={() => setPkChannel("jazzcash")}
                    label="JazzCash"
                  />
                </div>

                {pkChannel === "bank" ? (
                  <>
                    {/* ── Pakistan bank fields ──────────────────── */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-gray-400 mb-1 block">Bank</span>
                        <select
                          value={pkBankSelect}
                          onChange={(e) => setPkBankSelect(e.target.value)}
                          className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                        >
                          {PAKISTANI_BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                          <option value={OTHER}>Other (type your bank)</option>
                        </select>
                      </label>
                      <Field
                        label="Account holder name"
                        value={pkAccountHolder}
                        onChange={setPkAccountHolder}
                        placeholder="As on bank record"
                      />
                    </div>

                    {pkBankSelect === OTHER && (
                      <Field
                        label="Bank name"
                        value={pkCustomBankName}
                        onChange={setPkCustomBankName}
                        placeholder="e.g. Askari Bank"
                      />
                    )}

                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="IBAN"
                        value={pkIban}
                        onChange={(v) => setPkIban(v.toUpperCase().replace(/\s/g, ""))}
                        placeholder="PK36SCBL0000001123456702"
                        mono
                      />
                      <Field
                        label="Confirm IBAN"
                        value={pkConfirmIban}
                        onChange={(v) => setPkConfirmIban(v.toUpperCase().replace(/\s/g, ""))}
                        placeholder="Re-type IBAN"
                        mono
                      />
                    </div>

                    <InfoBox>
                      Enter your 24-character Pakistani IBAN (starts with PK). You can find it on your bank statement or mobile banking app.
                    </InfoBox>
                  </>
                ) : (
                  <>
                    {/* ── EasyPaisa / JazzCash fields ───────────── */}
                    <Field
                      label="Account holder name"
                      value={pkWalletHolder}
                      onChange={setPkWalletHolder}
                      placeholder="As registered on the account"
                    />
                    <Field
                      label={`${PK_WALLET_LABEL[pkChannel]} mobile number`}
                      value={pkWalletPhone}
                      onChange={(v) => setPkWalletPhone(v.replace(/[^\d+\s-]/g, ""))}
                      placeholder="0300 1234567"
                      mono
                    />
                    <InfoBox>
                      Enter the mobile number registered with your{" "}
                      {PK_WALLET_LABEL[pkChannel]} account. Make sure it&apos;s
                      correct — funds are sent directly to this number.
                    </InfoBox>
                  </>
                )}
              </>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <Field
                label="Amount (USD)"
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

            <InfoBox>
              Withdrawals are processed in USD to the details above. Once
              submitted the amount is held; rejection refunds it instantly.
            </InfoBox>
          </>
        ) : (
          <>
            {/* ── Crypto fields ───────────────────────────────── */}
            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Network</span>
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value)}
                className="w-full bg-bg-raised border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              >
                {NETWORKS.map((n) => (
                  <option key={n.value} value={n.value}>
                    {n.label}{n.tag ? ` — ${n.tag}` : ""}
                  </option>
                ))}
              </select>
            </label>

            <Field
              label="USDT wallet address"
              value={walletAddress}
              onChange={setWalletAddress}
              placeholder={network === "TRC20" ? "T..." : network === "ERC20" ? "0x..." : "Paste address"}
              mono
            />

            <div className="grid sm:grid-cols-2 gap-3">
              <Field
                label="Amount (USD)"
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

            <InfoBox>
              USDT will be sent to your wallet on the selected network.
              Double-check the address and network — sending to the wrong
              network may result in permanent loss of funds.
            </InfoBox>
          </>
        )}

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

/* ── Sub-components ──────────────────────────────────────────────────────── */

function MethodBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
        active
          ? "bg-accent text-white"
          : "text-gray-400 hover:text-gray-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function CountryBtn({
  active,
  onClick,
  flag,
  label,
  currency,
}: {
  active: boolean;
  onClick: () => void;
  flag: string;
  label: string;
  currency: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
        active
          ? "bg-accent text-white"
          : "text-gray-400 hover:text-gray-200"
      }`}
    >
      <span className="text-sm">{flag}</span>
      {label}
      <span className={`text-xs ${active ? "text-white/70" : "text-gray-500"}`}>
        {currency}
      </span>
    </button>
  );
}

function ChannelBtn({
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
      type="button"
      onClick={onClick}
      className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
        active ? "bg-accent text-white" : "text-gray-400 hover:text-gray-200"
      }`}
    >
      {label}
    </button>
  );
}

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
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
      <span>{children}</span>
    </div>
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
