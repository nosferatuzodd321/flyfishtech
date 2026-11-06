import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AuthCard from "@/components/AuthCard";

export const metadata = { title: "Sign in · Tradestokes" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.is_admin ? "/admin" : "/home");
  return <AuthCard mode="login" />;
}
