import type { Request, Response } from "express";
import { ZodError } from "zod";
import { getAuthSession } from "../../middleware/require-auth.js";
import { REST_DAYS } from "../../shared/constants.js";
import {
  DONATION_REQUEST_STATUS,
  findDonationRequestById,
  updateDonationRequestById,
  type DonationRequestRecord,
  type DonationRequestStatus,
} from "../donation-requests/donation-requests.service.js";
import {
  createDonationResponse,
  DONATION_RESPONSE_STATUS,
  findDonationResponseById,
  findDonationResponseByRequestAndDonor,
  findDonationResponses,
  isDuplicateKeyError,
  recordDonationCompletion,
  toDonationResponseResponse,
  transitionDonationResponseStatus,
  type DonationResponseRecord,
} from "./donation-responses.service.js";
import { createDonationResponseSchema } from "./donation-responses.validation.js";

type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: unknown;
  lastDonationDate?: string | Date | null;
};

const OPEN_REQUEST_STATUSES = new Set<DonationRequestStatus>([
  DONATION_REQUEST_STATUS.pending,
  DONATION_REQUEST_STATUS.approved,
]);

function sendError(response: Response, status: number, message: string) {
  return response.status(status).json({ error: { message } });
}

function getValidationMessage(error: ZodError): string {
  return error.issues[0]?.message ?? "Invalid request data.";
}

function getSessionUser(response: Response): SessionUser {
  return getAuthSession(response).user as SessionUser;
}

function isDonor(role: unknown): boolean {
  return role === "donor";
}

function isAdminOrVolunteer(role: unknown): boolean {
  return role === "admin" || role === "volunteer";
}

function canManageRequest(
  user: SessionUser,
  request: DonationRequestRecord,
): boolean {
  return isAdminOrVolunteer(user.role) || user.id === request.requesterUserId;
}

function canViewResponse(
  user: SessionUser,
  donationResponse: DonationResponseRecord,
  request: DonationRequestRecord,
): boolean {
  return (
    canManageRequest(user, request) || user.id === donationResponse.donorUserId
  );
}

// Returns a message when the donor is still inside the rest period,
// or null when they may respond. Same REST_DAYS rule as availability.
function getRestBlockMessage(user: SessionUser): string | null {
  if (!user.lastDonationDate) return null;

  const lastDonation = new Date(user.lastDonationDate);
  if (Number.isNaN(lastDonation.getTime())) return null;

  const eligible = new Date(lastDonation);
  eligible.setDate(eligible.getDate() + REST_DAYS);
  if (Date.now() >= eligible.getTime()) return null;

  const formatted = eligible.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `You are in a ${REST_DAYS}-day rest period after your last donation. You can respond to requests again on ${formatted}.`;
}

export async function createDonationResponseHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);

    if (!isDonor(user.role)) {
      return sendError(response, 403, "Only donors can respond to requests.");
    }

    // Resting donors cannot respond until their rest period ends.
    const restMessage = getRestBlockMessage(user);
    if (restMessage) {
      return sendError(response, 403, restMessage);
    }

    const parsed = createDonationResponseSchema.parse(request.body);
    const donationRequest = await findDonationRequestById(parsed.requestId);

    if (!donationRequest) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (donationRequest.requesterUserId === user.id) {
      return sendError(response, 403, "You cannot donate to your own request.");
    }

    if (!OPEN_REQUEST_STATUSES.has(donationRequest.status)) {
      return sendError(response, 409, "This request is not open for responses.");
    }

    const existing = await findDonationResponseByRequestAndDonor(
      parsed.requestId,
      user.id,
    );
    if (existing) {
      return sendError(
        response,
        409,
        "You have already responded to this request.",
      );
    }

    const created = await createDonationResponse({
      requestId: parsed.requestId,
      donorUserId: user.id,
      donorName: user.name?.trim() || "Unknown donor",
      donorEmail: user.email?.trim() || "",
    });

    return response
      .status(201)
      .json({ response: toDonationResponseResponse(created) });
  } catch (error) {
    if (error instanceof ZodError) {
      return sendError(response, 400, getValidationMessage(error));
    }

    if (isDuplicateKeyError(error)) {
      return sendError(
        response,
        409,
        "You have already responded to this request.",
      );
    }

    return sendError(response, 500, "Could not create donation response.");
  }
}

export async function getMyDonationResponsesHandler(
  _request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);

    if (!isDonor(user.role)) {
      return sendError(response, 403, "Only donors can view their responses.");
    }

    const responses = await findDonationResponses({ donorUserId: user.id });
    return response.status(200).json({
      responses: responses.map(toDonationResponseResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load your donation responses.");
  }
}

export async function getDonationResponseByIdHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);
    const id = String(request.params.id || "");
    const donationResponse = await findDonationResponseById(id);

    if (!donationResponse) {
      return sendError(response, 404, "Donation response not found.");
    }

    const donationRequest = await findDonationRequestById(
      donationResponse.requestId,
    );
    if (!donationRequest) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (!canViewResponse(user, donationResponse, donationRequest)) {
      return sendError(response, 403, "You cannot view this donation response.");
    }

    return response.status(200).json({
      response: toDonationResponseResponse(donationResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load donation response.");
  }
}

export async function getDonationResponsesForRequestHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);
    const requestId = String(request.params.requestId || "");
    const donationRequest = await findDonationRequestById(requestId);

    if (!donationRequest) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (!canManageRequest(user, donationRequest)) {
      return sendError(
        response,
        403,
        "You cannot view responses for this request.",
      );
    }

    const responses = await findDonationResponses({ requestId });
    return response.status(200).json({
      responses: responses.map(toDonationResponseResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load donation responses.");
  }
}

export async function cancelDonationResponseHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);
    const id = String(request.params.id || "");
    const existing = await findDonationResponseById(id);

    if (!existing) {
      return sendError(response, 404, "Donation response not found.");
    }

    if (!isDonor(user.role) || user.id !== existing.donorUserId) {
      return sendError(response, 403, "You can only cancel your own response.");
    }

    const updated = await transitionDonationResponseStatus(
      id,
      [DONATION_RESPONSE_STATUS.interested, DONATION_RESPONSE_STATUS.confirmed],
      DONATION_RESPONSE_STATUS.cancelled,
      { cancelledAt: new Date() },
    );

    if (!updated) {
      return sendError(
        response,
        409,
        "Only an interested or confirmed response can be cancelled.",
      );
    }

    return response.status(200).json({
      response: toDonationResponseResponse(updated),
    });
  } catch {
    return sendError(response, 500, "Could not cancel donation response.");
  }
}

export async function confirmDonationResponseHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);
    const id = String(request.params.id || "");
    const existing = await findDonationResponseById(id);

    if (!existing) {
      return sendError(response, 404, "Donation response not found.");
    }

    const donationRequest = await findDonationRequestById(existing.requestId);
    if (!donationRequest) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (!canManageRequest(user, donationRequest)) {
      return sendError(
        response,
        403,
        "You cannot confirm responses for this request.",
      );
    }

    const updated = await transitionDonationResponseStatus(
      id,
      [DONATION_RESPONSE_STATUS.interested],
      DONATION_RESPONSE_STATUS.confirmed,
      { confirmedAt: new Date() },
    );

    if (!updated) {
      return sendError(
        response,
        409,
        "Only an interested response can be confirmed.",
      );
    }

    return response.status(200).json({
      response: toDonationResponseResponse(updated),
    });
  } catch {
    return sendError(response, 500, "Could not confirm donation response.");
  }
}

export async function completeDonationResponseHandler(
  request: Request,
  response: Response,
) {
  try {
    const user = getSessionUser(response);
    const id = String(request.params.id || "");
    const existing = await findDonationResponseById(id);

    if (!existing) {
      return sendError(response, 404, "Donation response not found.");
    }

    const donationRequest = await findDonationRequestById(existing.requestId);
    if (!donationRequest) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (!canManageRequest(user, donationRequest)) {
      return sendError(
        response,
        403,
        "You cannot complete responses for this request.",
      );
    }

    const updated = await transitionDonationResponseStatus(
      id,
      [DONATION_RESPONSE_STATUS.confirmed],
      DONATION_RESPONSE_STATUS.completed,
      { completedAt: new Date() },
    );

    if (!updated) {
      return sendError(
        response,
        409,
        "Only a confirmed response can be completed.",
      );
    }

    await recordDonationCompletion(updated);

    // A completed donation finishes the request it was made for.
    const openForCompletion: DonationRequestStatus[] = [
      DONATION_REQUEST_STATUS.pending,
      DONATION_REQUEST_STATUS.approved,
      DONATION_REQUEST_STATUS.inprogress,
    ];
    if (openForCompletion.includes(donationRequest.status)) {
      await updateDonationRequestById(donationRequest._id.toString(), {
        status: DONATION_REQUEST_STATUS.done,
      });
    }

    return response.status(200).json({
      response: toDonationResponseResponse(updated),
    });
  } catch {
    return sendError(response, 500, "Could not complete donation response.");
  }
}
