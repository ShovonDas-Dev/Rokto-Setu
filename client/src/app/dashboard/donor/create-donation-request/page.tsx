import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuCirclePlus } from "react-icons/lu";

export default function DonorCreateDonationRequestPage() {
  return (
    <DashboardPagePlaceholder
      description="Submit a new blood donation request for someone in need."
      icon={LuCirclePlus}
      title="Create Donation Request"
    />
  );
}
