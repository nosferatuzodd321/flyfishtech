import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { apiError, apiOk, handleAuthError } from "@/lib/api";
import { getSiteSettings, setSiteClosed } from "@/lib/site-settings";
import { isCsrfSafe } from "@/lib/csrf";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getSiteSettings(true);
    return apiOk(settings);
  } catch (e) {
    return handleAuthError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isCsrfSafe(req)) return apiError("Bad request", 403);
    await requireAdmin();
    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid JSON");
    const closed = !!body.closed;
    const message =
      typeof body.message === "string" ? body.message : undefined;
    const updated = await setSiteClosed(closed, message);
    return apiOk(updated);
  } catch (e) {
    return handleAuthError(e);
  }
}
