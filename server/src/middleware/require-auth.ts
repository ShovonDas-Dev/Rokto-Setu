import type { RequestHandler, Response } from "express";
import { auth } from "../config/auth.js";
import { toHeaders } from "../shared/http.js";

export type AuthSession = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

const UNAUTHORIZED_MESSAGE = "You must be signed in to update your profile.";

export const requireAuth: RequestHandler = async (request, response, next) => {
  try {
    const session = await auth.api.getSession({
      headers: toHeaders(request.headers),
      query: { disableCookieCache: true },
    });

    if (!session) {
      response.status(401).json({ error: { message: UNAUTHORIZED_MESSAGE } });
      return;
    }

    response.locals.authSession = session;
    next();
  } catch {
    response.status(401).json({ error: { message: UNAUTHORIZED_MESSAGE } });
  }
};

export function getAuthSession(response: Response): AuthSession {
  return response.locals.authSession as AuthSession;
}
