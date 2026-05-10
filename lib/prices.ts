export const SUPPORTED_COINS = [
  { symbol: "BTC", name: "Bitcoin", cgId: "bitcoin", tint: "#f7931a" },
  { symbol: "ETH", name: "Ethereum", cgId: "ethereum", tint: "#627eea" },
  { symbol: "LTC", name: "Litecoin", cgId: "litecoin", tint: "#345d9d" },
  { symbol: "XRP", name: "Ripple", cgId: "ripple", tint: "#00aae4" },
  { symbol: "ADA", name: "Cardano", cgId: "cardano", tint: "#0033ad" },
  { symbol: "SOL", name: "Solana", cgId: "solana", tint: "#9945ff" },
  { symbol: "DOGE", name: "Dogecoin", cgId: "dogecoin", tint: "#c2a633" },
] as const;

export type CoinSymbol = (typeof SUPPORTED_COINS)[number]["symbol"];

export type CoinPrice = {
  symbol: string;
  name: string;
  cgId: string;
  tint: string;
  price: number | null;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
  sparkline: number[];
  high24h: number | null;
  low24h: number | null;
  updatedAt: string | null;
};

const COIN_BY_ID = Object.fromEntries(
  SUPPORTED_COINS.map((c) => [c.cgId, c])
);

export function fallbackPrices(): CoinPrice[] {
  // Shown when CoinGecko is unreachable. Values are illustrative, change24h=null flags as offline.
  const base: Record<string, number> = {
    BTC: 67500,
    ETH: 3450,
    LTC: 82,
    XRP: 0.53,
    ADA: 0.45,
    SOL: 145,
    DOGE: 0.16,
  };
  return SUPPORTED_COINS.map((c) => ({
    symbol: c.symbol,
    name: c.name,
    cgId: c.cgId,
    tint: c.tint,
    price: base[c.symbol] ?? null,
    change24h: null,
    marketCap: null,
    volume24h: null,
    sparkline: [],
    high24h: null,
    low24h: null,
    updatedAt: null,
  }));
}

type CgMarket = {
  id: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  market_cap: number | null;
  total_volume: number | null;
  high_24h: number | null;
  low_24h: number | null;
  last_updated: string;
  sparkline_in_7d?: { price: number[] };
};

export async function fetchPrices(): Promise<{
  prices: CoinPrice[];
  source: "live" | "fallback";
}> {
  const ids = SUPPORTED_COINS.map((c) => c.cgId).join(",");
  const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&sparkline=true&price_change_percentage=24h`;
  try {
    const res = await fetch(url, {
      next: { revalidate: 60 },
      headers: { accept: "application/json" },
    });
    if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
    const data = (await res.json()) as CgMarket[];

    const prices: CoinPrice[] = SUPPORTED_COINS.map((c) => {
      const m = data.find((d) => d.id === c.cgId);
      if (!m) {
        return {
          symbol: c.symbol,
          name: c.name,
          cgId: c.cgId,
          tint: c.tint,
          price: null,
          change24h: null,
          marketCap: null,
          volume24h: null,
          sparkline: [],
          high24h: null,
          low24h: null,
          updatedAt: null,
        };
      }
      const meta = COIN_BY_ID[m.id];
      return {
        symbol: meta.symbol,
        name: meta.name,
        cgId: meta.cgId,
        tint: meta.tint,
        price: m.current_price,
        change24h: m.price_change_percentage_24h,
        marketCap: m.market_cap,
        volume24h: m.total_volume,
        sparkline: m.sparkline_in_7d?.price ?? [],
        high24h: m.high_24h,
        low24h: m.low_24h,
        updatedAt: m.last_updated,
      };
    });
    return { prices, source: "live" };
  } catch {
    return { prices: fallbackPrices(), source: "fallback" };
  }
}
