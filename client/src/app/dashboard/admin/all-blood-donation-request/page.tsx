import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuDroplet } from "react-icons/lu";

export default function AdminAllBloodDonationRequestPage() {
  return (
    <DashboardPagePlaceholder
      description="Review and manage all blood donation requests across the platform."
      icon={LuDroplet}
      title="All Blood Donation Requests"
    />
  );
}
