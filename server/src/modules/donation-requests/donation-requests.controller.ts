import type { Request, Response } from "express";
import { ZodError } from "zod";
import { getAuthSession } from "../../middleware/require-auth.js";
import {
  createDonationRequest,
  deleteDonationRequestById,
  DONATION_REQUEST_STATUS,
  findDonationRequestById,
  findDonationRequests,
  toDonationRequestResponse,
  transitionDonationRequestStatus,
  updateDonationRequestById,
  type DonationRequestStatus,
} from "./donation-requests.service.js";
import {
  createDonationRequestSchema,
  updateDonationRequestSchema,
  updateDonationRequestStatusSchema,
} from "./donation-requests.validation.js";

function sendError(response: Response, status: number, message: string) {
  return response.status(status).json({ error: { message } });
}

function getValidationMessage(error: ZodError): string {
  return error.issues[0]?.message ?? "Invalid request data.";
}

function isDonor(role: unknown): boolean {
  return role === "donor";
}

function isAdminOrVolunteer(role: unknown): boolean {
  return role === "admin" || role === "volunteer";
}

export async function createDonationRequestHandler(request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;
    const status = (session.user as { status?: unknown }).status;

    if (!isDonor(role)) {
      return sendError(response, 403, "Only donors can create donation requests.");
    }

    if (status === "blocked") {
      return sendError(response, 403, "Blocked users cannot create donation requests.");
    }

    const parsed = createDonationRequestSchema.parse(request.body);
    const user = session.user as { id: string; name?: string | null; email?: string | null };

    const created = await createDonationRequest({
      requesterUserId: user.id,
      requesterName: user.name?.trim() || "Unknown donor",
      requesterEmail: user.email?.trim() || "",
      recipientName: parsed.recipientName,
      district: parsed.district,
      upazila: parsed.upazila,
      hospitalName: parsed.hospitalName,
      fullAddress: parsed.fullAddress,
      bloodGroup: parsed.bloodGroup,
      donationDate: parsed.donationDate,
      donationTime: parsed.donationTime,
      requestMessage: parsed.requestMessage,
    });

    return response.status(201).json({ request: toDonationRequestResponse(created) });
  } catch (error) {
    if (error instanceof ZodError) {
      return sendError(response, 400, getValidationMessage(error));
    }

    return sendError(response, 500, "Could not create donation request.");
  }
}

export async function getMyDonationRequestsHandler(_request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;

    if (!isDonor(role)) {
      return sendError(response, 403, "Only donors can view their own requests.");
    }

    const requests = await findDonationRequests({ requesterUserId: session.user.id });
    return response.status(200).json({
      requests: requests.map(toDonationRequestResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load your donation requests.");
  }
}

export async function getAllDonationRequestsHandler(_request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;

    if (!isAdminOrVolunteer(role)) {
      return sendError(response, 403, "Only admins and volunteers can view all requests.");
    }

    const requests = await findDonationRequests({});
    return response.status(200).json({
      requests: requests.map(toDonationRequestResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load donation requests.");
  }
}

export async function getOpenDonationRequestsHandler(_request: Request, response: Response) {
  try {
    const requests = await findDonationRequests({
      status: DONATION_REQUEST_STATUS.approved,
    });

    return response.status(200).json({
      requests: requests.map(toDonationRequestResponse),
    });
  } catch {
    return sendError(response, 500, "Could not load open donation requests.");
  }
}

export async function getDonationRequestByIdHandler(request: Request, response: Response) {
  try {
    const id = String(request.params.id || "");
    const record = await findDonationRequestById(id);

    if (!record) {
      return sendError(response, 404, "Donation request not found.");
    }

    return response.status(200).json({ request: toDonationRequestResponse(record) });
  } catch {
    return sendError(response, 500, "Could not load donation request.");
  }
}

const DONOR_TRANSITIONABLE_STATUSES: DonationRequestStatus[] = [
  DONATION_REQUEST_STATUS.approved,
  DONATION_REQUEST_STATUS.inprogress,
];

export async function updateDonationRequestStatusHandler(
  request: Request,
  response: Response,
) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;

    if (!isDonor(role)) {
      return sendError(response, 403, "Only donors can update their request status.");
    }

    const id = String(request.params.id || "");
    const record = await findDonationRequestById(id);

    if (!record) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (record.requesterUserId !== session.user.id) {
      return sendError(response, 403, "You can only update your own requests.");
    }

    const parsed = updateDonationRequestStatusSchema.parse(request.body);

    if (!DONOR_TRANSITIONABLE_STATUSES.includes(record.status)) {
      return sendError(
        response,
        409,
        "Only an in-progress request can be marked done or canceled.",
      );
    }

    const updated = await transitionDonationRequestStatus(
      id,
      session.user.id,
      DONOR_TRANSITIONABLE_STATUSES,
      parsed.status,
    );

    if (!updated) {
      return sendError(
        response,
        409,
        "Only an in-progress request can be marked done or canceled.",
      );
    }

    return response.status(200).json({ request: toDonationRequestResponse(updated) });
  } catch (error) {
    if (error instanceof ZodError) {
      return sendError(response, 400, getValidationMessage(error));
    }

    return sendError(response, 500, "Could not update donation request status.");
  }
}

export async function updateDonationRequestHandler(request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const id = String(request.params.id || "");
    const record = await findDonationRequestById(id);

    if (!record) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (record.requesterUserId !== session.user.id) {
      return sendError(response, 403, "You can only update your own requests.");
    }

    const parsed = updateDonationRequestSchema.parse(request.body);
    const updated = await updateDonationRequestById(id, parsed);

    if (!updated) {
      return sendError(response, 404, "Donation request not found.");
    }

    return response.status(200).json({ request: toDonationRequestResponse(updated) });
  } catch (error) {
    if (error instanceof ZodError) {
      return sendError(response, 400, getValidationMessage(error));
    }

    return sendError(response, 500, "Could not update donation request.");
  }
}

export async function deleteDonationRequestHandler(request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const id = String(request.params.id || "");
    const record = await findDonationRequestById(id);

    if (!record) {
      return sendError(response, 404, "Donation request not found.");
    }

    if (record.requesterUserId !== session.user.id) {
      return sendError(response, 403, "You can only delete your own requests.");
    }

    await deleteDonationRequestById(id);
    return response.status(200).json({ message: "Donation request deleted." });
  } catch {
    return sendError(response, 500, "Could not delete donation request.");
  }
}

export async function approveDonationRequestHandler(request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;

    if (!isAdminOrVolunteer(role)) {
      return sendError(response, 403, "Only admins and volunteers can approve requests.");
    }

    const id = String(request.params.id || "");
    const existing = await findDonationRequestById(id);
    if (!existing) {
      return sendError(response, 404, "Donation request not found.");
    }

    const updated = await updateDonationRequestById(id, {
      status: DONATION_REQUEST_STATUS.approved,
    });

    if (!updated) {
      return sendError(response, 404, "Donation request not found.");
    }

    return response.status(200).json({ request: toDonationRequestResponse(updated) });
  } catch {
    return sendError(response, 500, "Could not approve donation request.");
  }
}

export async function rejectDonationRequestHandler(request: Request, response: Response) {
  try {
    const session = getAuthSession(response);
    const role = (session.user as { role?: unknown }).role;

    if (!isAdminOrVolunteer(role)) {
      return sendError(response, 403, "Only admins and volunteers can reject requests.");
    }

    const id = String(request.params.id || "");
    const existing = await findDonationRequestById(id);
    if (!existing) {
      return sendError(response, 404, "Donation request not found.");
    }

    const updated = await updateDonationRequestById(id, {
      status: DONATION_REQUEST_STATUS.rejected,
    });

    if (!updated) {
      return sendError(response, 404, "Donation request not found.");
    }

    return response.status(200).json({ request: toDonationRequestResponse(updated) });
  } catch {
    return sendError(response, 500, "Could not reject donation request.");
  }
}
