import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { dashboardHomeForRole, normalizeDashboardRole } from "@/lib/dashboard";

export default async function DashboardIndexPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = normalizeDashboardRole((session.user as { role?: unknown }).role);
  redirect(dashboardHomeForRole(role));
}
