import type { IncomingHttpHeaders } from "node:http";

export function toHeaders(incoming: IncomingHttpHeaders): Headers {
  const headers = new Headers();

  for (const [name, value] of Object.entries(incoming)) {
    if (value === undefined) continue;

    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item);
      continue;
    }

    headers.set(name, value);
  }

  return headers;
}

export async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const payload = (await response.json()) as {
      error?: { message?: string };
      message?: string;
    };
    const message = payload.error?.message ?? payload.message;

    return typeof message === "string" && message.trim() ? message : fallback;
  } catch {
    return fallback;
  }
}
