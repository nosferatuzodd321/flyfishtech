import { requireUser } from "@/lib/auth";
import { apiOk, handleAuthError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireUser();
    return apiOk({
      id: user.id,
      name: user.name,
      email: user.email,
      balance: user.balance,
      isAdmin: !!user.is_admin,
    });
  } catch (e) {
    return handleAuthError(e);
  }
}
