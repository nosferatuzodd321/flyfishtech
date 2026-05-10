import { getCurrentUser } from "@/lib/auth";
import PublicNav from "@/components/public/PublicNav";
import Footer from "@/components/public/Footer";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <>
      <PublicNav authed={!!user} isAdmin={!!user?.is_admin} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
    </>
  );
}
