import type { Metadata } from "next";
import { DonationRequestsList } from "./donation-requests-list";

export const metadata: Metadata = {
  title: "Donation Requests | Rokto Setu",
  description: "Browse blood donation requests from people who need help.",
};

export default function DonationRequestsPage() {
  return <DonationRequestsList />;
}
