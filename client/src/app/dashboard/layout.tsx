import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { normalizeDashboardRole } from "@/lib/dashboard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

// Auth gating reads the session from request headers on every render,
// so this layout cannot ship a static shell — allow it to block instead
// of failing instant-navigation validation (see blocking-prerender-dynamic).
export const instant = false;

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
