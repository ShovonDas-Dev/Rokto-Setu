import type { Metadata } from "next";
import { RequestDetails } from "./request-details";

export const metadata: Metadata = {
  title: "Donation Request Details | Rokto Setu",
  description: "View the full details of a blood donation request.",
};

export default async function DonationRequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RequestDetails requestId={id} />;
}
