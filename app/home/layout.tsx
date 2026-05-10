import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site-settings";
import SupportButton from "@/components/SupportButton";
import SiteClosedPage from "@/components/SiteClosedPage";

// All /home/* pages share this layout so the floating Support button is
// available wherever a signed-in user happens to be. Admins use the
// dedicated MessagesTab, so we deliberately don't render this for /admin.
//
// We also enforce the site-closed kill-switch here. Doing it in the layout
// means there's no /home/* route a non-admin can reach when the site is
// down — including direct deep links to /home/trade. Pages still run their
// own auth checks on top, which is fine: defense in depth.
export default async function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, settings] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
  ]);

  if (!user) redirect("/login");

  if (settings.closed && !user.is_admin) {
    // Keep the support button available so users can still ask "when will
    // it reopen?" — messaging stays open during closed mode.
    return (
      <>
        <SiteClosedPage message={settings.closedMessage} />
        <SupportButton />
      </>
    );
  }

  return (
    <>
      {children}
      <SupportButton />
    </>
  );
}
