import { getCurrentUser } from "@/lib/auth";
import PublicNav from "@/components/public/PublicNav";
import Footer from "@/components/public/Footer";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <>
      <PublicNav authed={!!user} isAdmin={!!user?.is_admin} />
      <main className="min-h-[70vh]">{children}</main>
      <Footer />
    </>
  );
}
