"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Standalone sign-out button used on the site-closed page where we don't
// render the full TopBar.
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={logout}
      disabled={busy}
      className="px-3 py-1.5 rounded-lg text-sm text-gray-300 bg-bg-raised border border-border hover:bg-bg-hover disabled:opacity-50"
    >
      {busy ? "..." : "Sign out"}
    </button>
  );
}
