import { Router } from "express";
import { z } from "zod";
import { auth } from "../../config/auth.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { readErrorMessage, toHeaders } from "../../shared/http.js";

const router = Router();

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    image: z.string().nullable().optional(),
    bloodGroup: z.string().optional(),
    district: z.string().optional(),
    upazila: z.string().optional(),
  })
  .strict();

const protectedFields = new Set([
  "id",
  "email",
  "role",
  "status",
  "emailVerified",
]);

function sendError(
  response: import("express").Response,
  status: number,
  message: string,
) {
  return response.status(status).json({ error: { message } });
}

router.patch("/me", requireAuth, async (request, response) => {
  try {
    if (
      !request.body ||
      typeof request.body !== "object" ||
      Array.isArray(request.body)
    ) {
      return sendError(response, 400, "Request body must be a JSON object.");
    }

    const rejectedFields = Object.keys(request.body).filter((field) =>
      protectedFields.has(field),
    );
    if (rejectedFields.length) {
      return sendError(
        response,
        400,
        `These fields cannot be updated: ${rejectedFields.join(", ")}.`,
      );
    }

    const parsed = updateProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        response,
        400,
        "Only name, image, bloodGroup, district, and upazila can be updated.",
      );
    }

    const update: z.infer<typeof updateProfileSchema> = { ...parsed.data };
    if (update.image === "") update.image = null;

    if (Object.keys(update).length === 0) {
      return sendError(response, 400, "No profile fields were provided.");
    }

    const headers = toHeaders(request.headers);
    const updateResponse = await auth.api.updateUser({
      asResponse: true,
      body: update,
      headers,
    });

    if (!updateResponse.ok) {
      const message = await readErrorMessage(
        updateResponse,
        "Could not update your profile.",
      );
      return sendError(response, updateResponse.status, message);
    }

    for (const cookie of updateResponse.headers.getSetCookie()) {
      response.append("Set-Cookie", cookie);
    }

    const session = await auth.api.getSession({
      headers,
      query: { disableCookieCache: true },
    });
    if (!session) {
      return sendError(response, 401, "Session expired. Please sign in again.");
    }

    return response.status(200).json({ user: session.user });
  } catch {
    return sendError(
      response,
      500,
      "Could not update your profile. Please try again.",
    );
  }
});

export default router;
