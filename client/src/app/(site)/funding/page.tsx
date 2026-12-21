import type { Metadata } from "next";
import { FundingPage } from "./funding-page";

export const metadata: Metadata = {
  title: "Funding | Rokto Setu",
  description:
    "Support Rokto Setu's community outreach, donor education, and request coordination.",
};

export default function FundingRoutePage() {
  return <FundingPage />;
}
