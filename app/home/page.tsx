import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import UserDashboard from "@/components/UserDashboard";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.is_admin) redirect("/admin");

  return (
    <UserDashboard
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        balance: user.balance,
      }}
    />
  );
}
