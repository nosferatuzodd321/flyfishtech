import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import FeatureShell from "@/components/feature/FeatureShell";
import ConvertView from "./ConvertView";

export default async function ConvertPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <FeatureShell
      userName={user.name}
      title="Convert"
      subtitle="Swap between supported coins at the live mid-market rate. No order book, no slippage on small sizes."
    >
      <ConvertView />
    </FeatureShell>
  );
}
