import { NextRequest } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { apiError, apiOk } from "@/lib/api";
import { isCsrfSafe } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  if (!isCsrfSafe(req)) return apiError("Bad request", 403);
  await clearSessionCookie();
  return apiOk({ ok: true });
}
