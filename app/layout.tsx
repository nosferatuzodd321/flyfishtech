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
  let blocked = false;
  try {
    const ip = await getClientIpFromHeaders();
    const [currentUser, ipBlocked] = await Promise.all([
      getCurrentUser(),
      isIpBlocked(ip),
    ]);
    blocked = ipBlocked && !currentUser?.is_admin;
  } catch (e) {
    console.error("[layout] DB check failed:", e);
  }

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
