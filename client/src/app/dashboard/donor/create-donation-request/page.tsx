import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CreateDonationRequestForm } from "./create-donation-request-form";

export default async function DonorCreateDonationRequestPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const user = session.user as {
    id: string;
    name?: string | null;
    email?: string | null;
  };

  return (
    <CreateDonationRequestForm
      requesterEmail={user.email ?? ""}
      requesterId={user.id}
      requesterName={user.name ?? ""}
    />
  );
}
