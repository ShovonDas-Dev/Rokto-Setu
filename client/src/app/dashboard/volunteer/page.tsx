import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuLayoutDashboard } from "react-icons/lu";

export default function VolunteerDashboardPage() {
  return (
    <DashboardPagePlaceholder
      description="Overview of donation requests and funding activity for volunteers."
      icon={LuLayoutDashboard}
      title="Volunteer Overview"
    />
  );
}
