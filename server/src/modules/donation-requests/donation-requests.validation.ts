import { z } from "zod";

export const bloodGroups = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

const requiredText = (field: string) =>
  z.string().trim().min(1, `${field} is required.`);

export const createDonationRequestSchema = z
  .object({
    recipientName: requiredText("Recipient name"),
    district: requiredText("District"),
    upazila: requiredText("Upazila"),
    hospitalName: requiredText("Hospital name"),
    fullAddress: requiredText("Full address"),
    bloodGroup: z.enum(bloodGroups, {
      message: "Blood group must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-.",
    }),
    donationDate: requiredText("Donation date"),
    donationTime: requiredText("Donation time"),
    requestMessage: requiredText("Request message").min(
      10,
      "Request message must be at least 10 characters.",
    ),
  })
  .strict();

export const updateDonationRequestSchema = createDonationRequestSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required to update the request.",
  });

export const updateDonationRequestStatusSchema = z
  .object({
    status: z.enum(["done", "canceled"], {
      message: "Status must be done or canceled.",
    }),
  })
  .strict();

export type CreateDonationRequestInput = z.infer<
  typeof createDonationRequestSchema
>;
export type UpdateDonationRequestInput = z.infer<
  typeof updateDonationRequestSchema
>;
export type UpdateDonationRequestStatusInput = z.infer<
  typeof updateDonationRequestStatusSchema
>;
