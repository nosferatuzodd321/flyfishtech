import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import FeatureShell from "@/components/feature/FeatureShell";
import EarnView from "./EarnView";

export default async function EarnPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <FeatureShell
      userName={user.name}
      title="Earn"
      subtitle="Stake your assets and earn passive yield. Daily payouts, no lock-up on flexible pools."
    >
      <EarnView />
    </FeatureShell>
  );
}
