import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import FeatureShell from "@/components/feature/FeatureShell";
import SendView from "./SendView";

export default async function SendPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <FeatureShell
      userName={user.name}
      title="Send"
      subtitle="Send crypto to any external wallet on its native network. Make sure the address matches the network you select."
    >
      <SendView />
    </FeatureShell>
  );
}
