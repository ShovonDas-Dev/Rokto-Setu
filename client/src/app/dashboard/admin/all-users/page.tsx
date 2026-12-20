import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuUsers } from "react-icons/lu";

export default function AdminAllUsersPage() {
  return (
    <DashboardPagePlaceholder
      description="View and manage registered users, roles, and account status."
      icon={LuUsers}
      title="All Users"
    />
  );
}
