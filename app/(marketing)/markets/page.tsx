import PageHeader from "@/components/public/PageHeader";
import MarketsTable from "@/components/public/MarketsTable";
import { fetchPrices } from "@/lib/prices";

export const revalidate = 60;
export const metadata = { title: "Markets · Tradestokes" };

export default async function MarketsPage() {
  const { prices, source } = await fetchPrices();
  return (
    <>
      <PageHeader
        eyebrow="Markets"
        title="Live crypto prices"
        subtitle="Real-time pricing across the seven major assets you can trade on Tradestokes."
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <MarketsTable initialPrices={prices} initialSource={source} />
      </div>
    </>
  );
}
