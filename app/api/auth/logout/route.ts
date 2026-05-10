import { clearSessionCookie } from "@/lib/auth";
import { apiOk } from "@/lib/api";

export async function POST() {
  await clearSessionCookie();
  return apiOk({ ok: true });
}
