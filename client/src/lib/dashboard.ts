export type DashboardRole = "admin" | "volunteer" | "donor";

export function normalizeDashboardRole(role: unknown): DashboardRole {
  if (role === "admin" || role === "volunteer" || role === "donor") {
    return role;
  }
  // "user" is the legacy/default stored role name; treat as donor.
  return "donor";
}

export function dashboardHomeForRole(role: DashboardRole): string {
  if (role === "admin") return "/dashboard/admin/dashboard";
  return `/dashboard/${role}`;
}

export function isRoleAllowed(
  actual: DashboardRole,
  allowed: DashboardRole,
): boolean {
  return actual === allowed;
}
