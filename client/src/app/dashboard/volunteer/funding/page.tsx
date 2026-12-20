import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuHandCoins } from "react-icons/lu";

export default function VolunteerFundingPage() {
  return (
    <DashboardPagePlaceholder
      description="View platform funding totals."
      icon={LuHandCoins}
      title="Funding"
    />
  );
}
