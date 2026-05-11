import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import AccountClient from "@/components/AccountClient";
import AccountSections from "@/components/AccountSections";
import WithdrawalsHistory from "@/components/WithdrawalsHistory";
import { formatDateLong } from "@/lib/format";

export const metadata = { title: "Account · Tradilium" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.is_admin) redirect("/admin");

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar userName={user.name} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Account settings</h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage your profile, security, and preferences.
          </p>
        </div>

        <section className="gradient-border rounded-2xl bg-bg-card overflow-hidden mb-6">
          <div className="px-6 py-5 border-b border-border">
            <div className="font-medium">Profile</div>
            <div className="text-xs text-gray-500 mt-0.5">
              Your public account details
            </div>
          </div>
          <dl className="divide-y divide-border/60">
            <Row label="Name" value={user.name} />
            <Row label="Email" value={user.email} />
            <Row label="Member since" value={formatDateLong(user.created_at)} />
            <Row
              label="Current balance"
              value={new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
              }).format(user.balance)}
            />
          </dl>
        </section>

        <div className="mb-6">
          <AccountClient />
        </div>

        <div className="mb-6">
          <WithdrawalsHistory />
        </div>

        <AccountSections />
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-6 py-4 flex items-center justify-between text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-100">{value}</dd>
    </div>
  );
}
