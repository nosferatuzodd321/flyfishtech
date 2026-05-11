import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import FeatureShell from "@/components/feature/FeatureShell";
import ReferView from "./ReferView";

export default async function ReferPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <FeatureShell
      userName={user.name}
      title="Refer & earn"
      subtitle="Invite friends to FlyFishTech. You get $10 when they fund their first trade, and they get $5 to start."
    >
      <ReferView userName={user.name} />
    </FeatureShell>
  );
}
