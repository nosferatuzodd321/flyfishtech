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
