import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuLayoutDashboard } from "react-icons/lu";

export default function AdminDashboardPage() {
  return (
    <DashboardPagePlaceholder
      description="Overview of platform activity, users, funding, and donation requests."
      icon={LuLayoutDashboard}
      title="Admin Overview"
    />
  );
}
