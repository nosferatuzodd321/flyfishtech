export const PAKISTANI_BANKS = [
  "Habib Bank Limited (HBL)",
  "United Bank Limited (UBL)",
  "MCB Bank",
  "Allied Bank Limited (ABL)",
  "National Bank of Pakistan (NBP)",
  "Meezan Bank",
  "Bank Alfalah",
  "Bank Al Habib",
  "Faysal Bank",
  "Standard Chartered Pakistan",
  "Askari Bank",
  "JS Bank",
  "Soneri Bank",
  "BankIslami Pakistan",
  "The Bank of Punjab",
  "Silk Bank",
  "Summit Bank",
  "First Women Bank",
  "Zarai Taraqiati Bank (ZTBL)",
  "SME Bank",
] as const;

export type PakistaniBank = (typeof PAKISTANI_BANKS)[number];

// ── Mobile wallets (EasyPaisa / JazzCash) ─────────────────────────────────────
export const PK_MOBILE_WALLETS = ["easypaisa", "jazzcash"] as const;
export type PkMobileWallet = (typeof PK_MOBILE_WALLETS)[number];

/** Display label for a mobile-wallet provider. */
export const PK_WALLET_LABEL: Record<PkMobileWallet, string> = {
  easypaisa: "EasyPaisa",
  jazzcash: "JazzCash",
};

/**
 * Normalise a Pakistani mobile number to local 11-digit form (03XXXXXXXXX).
 *
 * Accepts common ways users type the number — with a leading 0, with the
 * +92 / 0092 / 92 country code, or with spaces/dashes — and rejects anything
 * that isn't a valid PK mobile (which always starts 03 and is 11 digits).
 * Returns the normalised string, or null if invalid.
 */
export function normalizePkMobile(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let d = input.replace(/\D/g, "");
  if (d.startsWith("0092")) d = d.slice(4);
  else if (d.startsWith("92")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  // `d` is now expected to be the 10-digit subscriber number starting with 3.
  return /^3\d{9}$/.test(d) ? "0" + d : null;
}
