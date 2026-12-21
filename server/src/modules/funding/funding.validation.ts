import { z } from "zod";

const amountSchema = z.preprocess((value) => {
  if (typeof value === "string" && value.trim() !== "") {
    const normalized = value.trim();
    return /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
  }

  return value;
}, z.number().int().positive("Amount must be a positive whole number."));

const callbackText = (field: string) =>
  z.string().trim().min(1, `${field} is required.`).max(200);

export const initiateFundingSchema = z
  .object({
    amount: amountSchema,
  })
  .strict();

export const successCallbackSchema = z
  .object({
    val_id: callbackText("Validation ID"),
    tran_id: callbackText("Transaction ID"),
  })
  .loose();

export const redirectCallbackSchema = z
  .object({
    tran_id: callbackText("Transaction ID").optional(),
  })
  .loose();

export const mockCallbackSchema = z
  .object({
    tran_id: callbackText("Transaction ID"),
  })
  .loose();

export type InitiateFundingInput = z.infer<typeof initiateFundingSchema>;
export type SuccessCallbackInput = z.infer<typeof successCallbackSchema>;
