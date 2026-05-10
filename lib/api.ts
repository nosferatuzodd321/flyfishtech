import { NextResponse } from "next/server";
import { isSiteClosed } from "./site-settings";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function handleAuthError(e: unknown) {
  const msg = e instanceof Error ? e.message : "Unknown";
  if (msg === "UNAUTHORIZED") return apiError("Not authenticated", 401);
  if (msg === "FORBIDDEN") return apiError("Forbidden", 403);
  if (msg === "SITE_CLOSED") {
    return apiError(
      "The site is currently closed. Please try again later.",
      503,
    );
  }
  // Never expose raw internal error messages to clients — they may leak
  // database details, file paths, or stack frames.
  console.error("[api] unhandled error:", e);
  return apiError("An internal error occurred. Please try again.", 500);
}

/**
 * Throws SITE_CLOSED if the site is closed for the given user. Admins are
 * always allowed through. Use at the top of state-changing API handlers
 * (POST trade, POST message, POST withdrawal, etc.) so a non-admin can't
 * mutate state during a maintenance window.
 */
export async function assertSiteOpen(user: { is_admin: number | boolean }) {
  if (user.is_admin) return;
  if (await isSiteClosed()) throw new Error("SITE_CLOSED");
}
