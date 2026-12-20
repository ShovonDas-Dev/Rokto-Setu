import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuList } from "react-icons/lu";

export default function DonorMyDonationRequestsPage() {
  return (
    <DashboardPagePlaceholder
      description="View and manage the donation requests you have created."
      icon={LuList}
      title="My Donation Requests"
    />
  );
}
