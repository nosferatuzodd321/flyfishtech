import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import PriceTicker from "@/components/public/PriceTicker";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/components/ThemeProvider";
import BlockedPage from "@/components/BlockedPage";
import { isIpBlocked } from "@/lib/blocked-ips";
import { getClientIpFromHeaders } from "@/lib/ip";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "FlyFishTech",
  description: "Trade smart. Move fast.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ip = await getClientIpFromHeaders();
  // Admins are exempt from the IP block — otherwise they could lock
  // themselves out of the dashboard by blocking their own IP and have no
  // way back in short of editing the DB directly.
  const [currentUser, ipBlocked] = await Promise.all([
    getCurrentUser(),
    isIpBlocked(ip),
  ]);
  const blocked = ipBlocked && !currentUser?.is_admin;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          // No-FOUC theme bootstrap. Runs before React hydrates.
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body>
        <ThemeProvider>
          <ToastProvider>
            {blocked ? (
              <BlockedPage />
            ) : (
              <>
                <PriceTicker />
                {children}
              </>
            )}
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
