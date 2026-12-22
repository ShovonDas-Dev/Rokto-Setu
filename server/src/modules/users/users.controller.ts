import type { Request, Response } from "express";
import { z } from "zod";
import { getAuthSession } from "../../middleware/require-auth.js";
import {
  findUserById,
  listUsers,
  normalizeUserRole,
  toUserResponse,
  updateUserRole,
  updateUserStatus,
  USER_ROLE,
} from "./users.service.js";

const updateStatusSchema = z
  .object({
    status: z.enum(["active", "blocked"], {
      message: "Status must be active or blocked.",
    }),
  })
  .strict();

const updateRoleSchema = z
  .object({
    role: z.enum(["donor", "volunteer"], {
      message: "Only donor and volunteer roles can be assigned.",
    }),
  })
  .strict();

function sendError(response: Response, status: number, message: string) {
  return response.status(status).json({ error: { message } });
}

function rejectNonAdmin(response: Response): boolean {
  const role = (getAuthSession(response).user as { role?: unknown }).role;

  if (role === USER_ROLE.admin) return false;

  sendError(response, 403, "Only admins can manage users.");
  return true;
}

export async function listUsersHandler(_request: Request, response: Response) {
  try {
    if (rejectNonAdmin(response)) return;

    return response.status(200).json({ users: await listUsers() });
  } catch {
    return sendError(response, 500, "Could not load users.");
  }
}

export async function updateUserStatusHandler(
  request: Request,
  response: Response,
) {
  try {
    if (rejectNonAdmin(response)) return;

    const parsed = updateStatusSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        response,
        400,
        parsed.error.issues[0]?.message ?? "Invalid request data.",
      );
    }

    const id = String(request.params.id || "");
    const updated = await updateUserStatus(id, parsed.data.status);
    if (!updated) {
      return sendError(response, 404, "User not found.");
    }

    return response.status(200).json({ user: toUserResponse(updated) });
  } catch {
    return sendError(response, 500, "Could not update user status.");
  }
}

export async function updateUserRoleHandler(
  request: Request,
  response: Response,
) {
  try {
    if (rejectNonAdmin(response)) return;

    const parsed = updateRoleSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        response,
        400,
        parsed.error.issues[0]?.message ?? "Invalid request data.",
      );
    }

    const id = String(request.params.id || "");
    const existing = await findUserById(id);
    if (!existing) {
      return sendError(response, 404, "User not found.");
    }

    if (normalizeUserRole(existing.role) === USER_ROLE.admin) {
      return sendError(
        response,
        400,
        "Admin accounts are managed directly in the database.",
      );
    }

    const updated = await updateUserRole(id, parsed.data.role);
    if (!updated) {
      return sendError(response, 404, "User not found.");
    }

    return response.status(200).json({ user: toUserResponse(updated) });
  } catch {
    return sendError(response, 500, "Could not update user role.");
  }
}
