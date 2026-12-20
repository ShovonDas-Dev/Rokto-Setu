import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { normalizeDashboardRole } from "@/lib/dashboard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = normalizeDashboardRole((session.user as { role?: unknown }).role);

  return (
    <DashboardShell
      role={role}
      userImage={session.user.image}
      userName={session.user.name || "User"}
    >
      {children}
    </DashboardShell>
  );
}
