import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuLayoutDashboard } from "react-icons/lu";

export default function DonorDashboardPage() {
  return (
    <DashboardPagePlaceholder
      description="Your recent donation requests and quick actions."
      icon={LuLayoutDashboard}
      title="Donor Overview"
    />
  );
}
