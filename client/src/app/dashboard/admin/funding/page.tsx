import { DashboardPagePlaceholder } from "@/components/dashboard/DashboardPagePlaceholder";
import { LuHandCoins } from "react-icons/lu";

export default function AdminFundingPage() {
  return (
    <DashboardPagePlaceholder
      description="Track funding contributions and platform funding totals."
      icon={LuHandCoins}
      title="Funding"
    />
  );
}
