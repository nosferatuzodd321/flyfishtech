import { fetchPrices } from "@/lib/prices";
import { apiOk } from "@/lib/api";

export const revalidate = 60;

export async function GET() {
  const { prices, source } = await fetchPrices();
  return apiOk({ prices, source, fetchedAt: new Date().toISOString() });
}
