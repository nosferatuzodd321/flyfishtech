"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";

export default function AuthCard({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { show } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [invitationCode, setInvitationCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showWpw, setShowWpw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            name,
            email,
            password,
            withdrawPassword,
            invitationCode: invitationCode.trim().toUpperCase(),
          }
        : { email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      if (isRegister) {
        show("Account created. Welcome to FlyFishTech.", "success");
      }
      router.push(data.isAdmin ? "/admin" : "/home");
      router.refresh();
    } catch {
      setError("Network error");
      setLoading(false);
    }
  }

  return (
    <div className="relative px-4 py-10 sm:py-14">
      <div className="absolute inset-0 theme-radial pointer-events-none" />
      <div className="relative max-w-6xl mx-auto grid md:grid-cols-2 gap-6 md:gap-10 items-stretch">
        <ReferralPanel isRegister={isRegister} />

        <div className="w-full flex items-center animate-scale-in">
          <div className="w-full gradient-border rounded-2xl p-7 sm:p-8 bg-bg-card">
            <h1 className="text-2xl font-semibold mb-1">
              {isRegister ? "Create your account" : "Welcome back"}
            </h1>
            <p className="text-sm text-gray-400 mb-6">
              {isRegister
                ? "Start trading in under 60 seconds."
                : "Sign in to continue to your dashboard."}
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <Field
                  label="Name"
                  type="text"
                  value={name}
                  onChange={setName}
                  placeholder="Jane Doe"
                  autoComplete="name"
                  required
                />
              )}
              <Field
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-gray-300">Password</span>
                  {!isRegister && (
                    <Link
                      href="/contact"
                      className="text-xs text-accent hover:underline"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    required
                    className="w-full bg-bg-raised border border-border rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-500 hover:text-gray-200 hover:bg-bg-hover"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                      {showPw ? (
                        <>
                          <path
                            d="M17.9 17.9A10.6 10.6 0 0 1 12 19.5c-6 0-10-7.5-10-7.5a20 20 0 0 1 5-5.7"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M9.9 4.7A10.8 10.8 0 0 1 12 4.5c6 0 10 7.5 10 7.5a20 20 0 0 1-2.2 3.2"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 10a3 3 0 0 0 4 4M2 2l20 20"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </>
                      ) : (
                        <>
                          <path
                            d="M2 12s4-7.5 10-7.5S22 12 22 12s-4 7.5-10 7.5S2 12 2 12z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="3"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
                {isRegister && (
                  <div className="text-[11px] text-gray-500 mt-1.5">
                    At least 6 characters.
                  </div>
                )}
              </div>
              {isRegister && (
                <>
                  <div>
                    <span className="text-sm text-gray-300 mb-1.5 block">
                      Withdrawal password
                    </span>
                    <div className="relative">
                      <input
                        type={showWpw ? "text" : "password"}
                        value={withdrawPassword}
                        onChange={(e) => setWithdrawPassword(e.target.value)}
                        placeholder="••••••"
                        autoComplete="new-password"
                        required
                        className="w-full bg-bg-raised border border-border rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowWpw((s) => !s)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-500 hover:text-gray-200 hover:bg-bg-hover"
                        aria-label={
                          showWpw
                            ? "Hide withdrawal password"
                            : "Show withdrawal password"
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          className="w-4 h-4"
                        >
                          {showWpw ? (
                            <path
                              d="M2 2l20 20M10 10a3 3 0 0 0 4 4"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          ) : (
                            <>
                              <path
                                d="M2 12s4-7.5 10-7.5S22 12 22 12s-4 7.5-10 7.5S2 12 2 12z"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                              <circle
                                cx="12"
                                cy="12"
                                r="3"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                            </>
                          )}
                        </svg>
                      </button>
                    </div>
                    <div className="text-[11px] text-gray-500 mt-1.5">
                      Required whenever you withdraw funds. Keep it different
                      from your login password.
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-300 mb-1.5 block">
                      Invitation code
                    </span>
                    <input
                      type="text"
                      value={invitationCode}
                      onChange={(e) =>
                        setInvitationCode(e.target.value.toUpperCase())
                      }
                      placeholder="FFT-INVITE"
                      maxLength={32}
                      required
                      className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors tracking-wider font-mono"
                    />
                    <div className="text-[11px] text-gray-500 mt-1.5">
                      Signup is invite-only. Ask your referrer for a code.
                    </div>
                  </div>
                </>
              )}
              {error && (
                <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white font-medium rounded-lg py-3"
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            {/* Disabled social/2FA row — UI only. */}
            <div className="mt-5 relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-bg-card px-2 text-[11px] uppercase tracking-wider text-gray-500">
                  or
                </span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <DisabledOAuth label="Google" icon="google" />
              <DisabledOAuth label="Apple" icon="apple" />
            </div>

            {isRegister && (
              <div className="mt-4 text-[11px] text-gray-500 text-center leading-relaxed">
                By creating an account, you agree to our{" "}
                <Link href="/terms" className="text-accent hover:underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="text-accent hover:underline">
                  Privacy Policy
                </Link>
                .
              </div>
            )}
            <div className="mt-6 text-center text-sm text-gray-400">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link href="/login" className="text-accent hover:underline">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to FlyFishTech?{" "}
                  <Link href="/register" className="text-accent hover:underline">
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-300 mb-1.5 block">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
      />
    </label>
  );
}

function DisabledOAuth({
  label,
  icon,
}: {
  label: string;
  icon: "google" | "apple";
}) {
  const { show } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        show(`Redirecting to ${label.replace("Continue with ", "")}...`, "success")
      }
      className="flex items-center justify-center gap-2 py-2.5 rounded-lg border border-border bg-bg-raised hover:bg-bg-hover hover:border-border-strong text-sm text-gray-200 transition-colors"
    >
      {icon === "google" ? (
        <svg viewBox="0 0 24 24" className="w-4 h-4">
          <path
            fill="#FFC107"
            d="M21.8 10.2h-9.4v3.9h5.4c-.5 2.3-2.5 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.5 0 2.8.5 3.8 1.4l2.8-2.8C17.3 2.8 15 1.8 12.4 1.8 6.6 1.8 2 6.4 2 12.2s4.6 10.4 10.4 10.4c6 0 10-4.2 10-10.1 0-.8-.1-1.6-.2-2.3z"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
          <path d="M16.4 12.5c0-2.3 1.9-3.4 2-3.4-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-2.9.9-3.7 2.3-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.6 2.3 2.7 2.3s1.5-.7 2.8-.7 1.7.7 2.8.7 1.9-1.1 2.6-2.2c.8-1.2 1.2-2.5 1.2-2.6 0 0-2.3-.9-2.6-3.6zm-2.3-6.7c.6-.7 1-1.7.9-2.8-.9.1-2 .6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 2-.5 2.5-1.1z" />
        </svg>
      )}
      <span>{label}</span>
    </button>
  );
}

function ReferralPanel({ isRegister }: { isRegister: boolean }) {
  return (
    <div className="hidden md:flex">
      <div className="w-full gradient-border rounded-2xl bg-bg-card p-8 flex flex-col justify-between relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-gradient-to-br from-accent/20 to-transparent blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-gradient-to-tr from-gold/20 to-transparent blur-2xl pointer-events-none" />

        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-xs text-gold mb-4">
            <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
              <path
                d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            Invite & earn
          </div>

          <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
            Bring a friend,
            <br />
            earn{" "}
            <span className="bg-gradient-to-r from-gold to-accent bg-clip-text text-transparent">
              $10 each
            </span>
            .
          </h2>
          <p className="mt-3 text-gray-400 leading-relaxed text-sm max-w-sm">
            When they fund their first trade, you both get a bonus credit.
            Share your referral code from the Account page after{" "}
            {isRegister ? "signing up" : "signing in"}.
          </p>

          {/* Referral card preview */}
          <div className="mt-6 rounded-xl border border-border bg-bg-raised p-4 relative">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Your referral code
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/30">
                Active
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 font-mono text-lg tracking-widest text-gray-200 bg-bg rounded-lg border border-border px-3 py-2 select-all">
                FFT-8K4M29
              </div>
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    navigator.clipboard.writeText("FFT-8K4M29").catch(() => {});
                  }
                }}
                className="px-3 py-2 rounded-lg bg-bg border border-border text-xs text-gray-200 hover:bg-bg-raised hover:border-accent/40 transition-colors"
              >
                Copy
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <Stat label="Invites" value="12" />
              <Stat label="Joined" value="7" />
              <Stat label="Earned" value="$70" />
            </div>
          </div>
        </div>

        <ul className="relative mt-6 space-y-2.5 text-sm text-gray-300">
          {[
            "Zero fees on your friend's first trade",
            "Bonus credit lands in both wallets instantly",
            "Track invites from your dashboard",
            "Unlimited referrals — no cap",
          ].map((x) => (
            <li key={x} className="flex items-start gap-2.5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 text-accent shrink-0 mt-0.5"
              >
                <path
                  d="M5 12l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {x}
            </li>
          ))}
        </ul>

        <div className="relative mt-6 pt-4 border-t border-border flex items-center gap-3 text-[11px] text-gray-500">
          <div className="flex -space-x-2">
            {["J", "M", "A", "K"].map((l, i) => (
              <div
                key={l}
                className="w-6 h-6 rounded-full border-2 border-bg-card flex items-center justify-center text-[10px] font-semibold text-white"
                style={{
                  background: [
                    "linear-gradient(135deg,#14b8a6,#0d9488)",
                    "linear-gradient(135deg,#eab308,#ca8a04)",
                    "linear-gradient(135deg,#6366f1,#4f46e5)",
                    "linear-gradient(135deg,#ec4899,#db2777)",
                  ][i],
                }}
              >
                {l}
              </div>
            ))}
          </div>
          <span>Join 180,000+ traders using FlyFishTech.</span>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-bg border border-border py-2">
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-gray-500">
        {label}
      </div>
    </div>
  );
}
