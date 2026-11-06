import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import TradePageClient from "@/components/trade/TradePageClient";

export const metadata = { title: "Trade · Tradestokes" };

export default async function TradePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.is_admin) redirect("/admin");

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar userName={user.name} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <TradePageClient balance={user.balance} />
      </main>
    </div>
  );
}
