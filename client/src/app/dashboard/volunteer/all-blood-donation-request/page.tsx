import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuDroplet } from "react-icons/lu";

export default function VolunteerAllBloodDonationRequestPage() {
  return (
    <DashboardPagePlaceholder
      description="Review all blood donation requests and update their status."
      icon={LuDroplet}
      title="All Blood Donation Requests"
    />
  );
}
