export type DonationRequestStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled"
  | "approved"
  | "rejected";

export type DonationRequest = {
  id: string;
  requesterUserId?: string;
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  createdAt: string;
  updatedAt: string;
};
