/**
 * Common Indian banks for the withdrawal form dropdown.
 * Not exhaustive — users can type a custom name if needed.
 */
export const INDIAN_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "Bank of India",
  "Indian Bank",
  "Central Bank of India",
  "IDFC FIRST Bank",
  "Yes Bank",
  "IndusInd Bank",
  "Federal Bank",
  "RBL Bank",
  "South Indian Bank",
  "Karnataka Bank",
  "Karur Vysya Bank",
  "City Union Bank",
  "Bandhan Bank",
  "AU Small Finance Bank",
  "Jammu & Kashmir Bank",
  "Indian Overseas Bank",
  "UCO Bank",
  "Punjab & Sind Bank",
  "DCB Bank",
  "Tamilnad Mercantile Bank",
  "Dhanlaxmi Bank",
] as const;

export type IndianBank = (typeof INDIAN_BANKS)[number];
