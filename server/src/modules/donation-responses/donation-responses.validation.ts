import { z } from "zod";

export const createDonationResponseSchema = z
  .object({
    requestId: z.string().trim().min(1, "Request ID is required."),
  })
  .strict();

export type CreateDonationResponseInput = z.infer<
  typeof createDonationResponseSchema
>;
