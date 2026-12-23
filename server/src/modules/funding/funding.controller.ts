import type { Request, Response } from "express";
import { ZodError } from "zod";
import {
  createVerifiedContribution,
  getFundingSummary,
  listContributions,
} from "./funding.service.js";
import {
  getClientUrl,
  isMockModeEnabled,
  isMockTransactionId,
  sslcommerzGateway,
} from "./funding.sslcommerz.js";
import {
  initiateFundingSchema,
  mockCallbackSchema,
  redirectCallbackSchema,
  successCallbackSchema,
} from "./funding.validation.js";

type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
};

type PaymentStatus =
  | "success"
  | "failed"
  | "canceled"
  | "invalid"
  | "mock-success"
  | "mock-failed"
  | "mock-canceled";

function sendError(response: Response, status: number, message: string) {
  return response.status(status).json({ error: { message } });
}

function getValidationMessage(error: ZodError): string {
  return error.issues[0]?.message ?? "Invalid request data.";
}

function safeErrorSummary(error: unknown): string {
  if (!(error instanceof Error)) return "UnknownError";

  let message = error.message.replace(/\s+/g, " ").trim().slice(0, 200);
  for (const key of [
    "SSLCZ_STORE_ID",
    "SSLCZ_STORE_PASSWORD",
    "BETTER_AUTH_SECRET",
    "MONGODB_URI",
  ]) {
    const secret = process.env[key]?.trim();
    if (secret) message = message.split(secret).join("[redacted]");
  }

  return `${error.name}: ${message}`;
}

async function getSessionUser(response: Response): Promise<SessionUser> {
  // Loaded on demand so public callback handlers do not initialize Better Auth.
  const { getAuthSession } = await import("../../middleware/require-auth.js");
  return getAuthSession(response).user as SessionUser;
}

function callbackValues(request: Request): Record<string, unknown> {
  const query = request.query as Record<string, unknown>;
  const body =
    request.body && typeof request.body === "object" && !Array.isArray(request.body)
      ? (request.body as Record<string, unknown>)
      : {};

  return { ...query, ...body };
}

function redirectToFunding(
  response: Response,
  status: PaymentStatus,
  providerTransactionId?: string,
) {
  let clientUrl = "http://localhost:3000";
  try {
    clientUrl = getClientUrl();
  } catch {
    // Use the local client fallback when client URL configuration is invalid.
  }

  const url = new URL(clientUrl);
  url.searchParams.set("payment", status);

  if (providerTransactionId) {
    url.searchParams.set("tran_id", providerTransactionId.slice(0, 200));
  }

  return response.redirect(302, url.toString());
}

function mockCallbackHandler(status: PaymentStatus) {
  return (request: Request, response: Response) => {
    if (!isMockModeEnabled()) {
      return redirectToFunding(response, "invalid");
    }

    const callback = mockCallbackSchema.safeParse(callbackValues(request));
    if (!callback.success || !isMockTransactionId(callback.data.tran_id)) {
      return redirectToFunding(
        response,
        "invalid",
        callback.success ? callback.data.tran_id : undefined,
      );
    }

    return redirectToFunding(response, status, callback.data.tran_id);
  };
}

export async function initiateFundingHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = await getSessionUser(response);
    const parsed = initiateFundingSchema.parse(request.body);

    const checkout = await sslcommerzGateway.createCheckout({
      amount: parsed.amount,
      contributorUserId: user.id,
      contributorName: user.name?.trim() || "Supporter",
      contributorEmail: user.email?.trim() || "",
    });

    return response.status(200).json({ checkout });
  } catch (error) {
    if (error instanceof ZodError) {
      return sendError(response, 400, getValidationMessage(error));
    }

    console.warn("[funding] Could not initiate funding", {
      error: safeErrorSummary(error),
    });
    return sendError(response, 500, "Could not initiate funding.");
  }
}

export async function handleFundingSuccess(
  request: Request,
  response: Response,
) {
  try {
    const callback = successCallbackSchema.parse(callbackValues(request));
    const verification = await sslcommerzGateway.verifyPayment({
      valId: callback.val_id,
      tranId: callback.tran_id,
    });

    if (verification.verified) {
      await createVerifiedContribution(verification);
      return redirectToFunding(
        response,
        "success",
        verification.providerTransactionId,
      );
    }

    console.warn("[funding] Success callback verification did not pass", {
      tranIdSuffix: callback.tran_id.slice(-12),
    });
    return redirectToFunding(response, "invalid", callback.tran_id);
  } catch (error) {
    console.warn("[funding] Success callback failed", {
      error: safeErrorSummary(error),
    });
    return redirectToFunding(response, "invalid");
  }
}

export function handleFundingFail(request: Request, response: Response) {
  const callback = redirectCallbackSchema.safeParse(callbackValues(request));

  return redirectToFunding(
    response,
    "failed",
    callback.success ? callback.data.tran_id : undefined,
  );
}

export function handleFundingCancel(request: Request, response: Response) {
  const callback = redirectCallbackSchema.safeParse(callbackValues(request));

  return redirectToFunding(
    response,
    "canceled",
    callback.success ? callback.data.tran_id : undefined,
  );
}

export const handleFundingMockSuccess = mockCallbackHandler("mock-success");
export const handleFundingMockFail = mockCallbackHandler("mock-failed");
export const handleFundingMockCancel = mockCallbackHandler("mock-canceled");

export async function getFundingHistoryHandler(
  _request: Request,
  response: Response,
) {
  try {
    return response.status(200).json({
      contributions: await listContributions(),
    });
  } catch {
    return sendError(response, 500, "Could not load funding history.");
  }
}

export async function getFundingSummaryHandler(
  _request: Request,
  response: Response,
) {
  try {
    return response.status(200).json({ summary: await getFundingSummary() });
  } catch {
    return sendError(response, 500, "Could not load funding summary.");
  }
}
