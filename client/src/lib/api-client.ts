export type ApiErrorKind =
  | "configuration"
  | "network"
  | "http"
  | "invalid-response";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly kind: ApiErrorKind,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApiRequestError";
  }
}

export function getApiUrl(path: string): URL {
  // In the browser, always build same-origin URLs so the Next.js rewrite
  // proxy forwards the request to the backend and the session cookie is
  // sent with it (the cookie is scoped to this origin, not the API host).
  if (typeof window !== "undefined") {
    let sameOriginUrl: URL;

    try {
      sameOriginUrl = new URL(
        path.replace(/^\/+/, ""),
        `${window.location.origin}/`,
      );
    } catch (cause) {
      throw new ApiRequestError(
        "The API request path is invalid.",
        "configuration",
        undefined,
        { cause },
      );
    }

    if (sameOriginUrl.origin !== window.location.origin) {
      throw new ApiRequestError(
        "API request paths must use the configured API origin.",
        "configuration",
      );
    }

    return sameOriginUrl;
  }

  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (!configuredBaseUrl) {
    throw new ApiRequestError(
      "The API base URL is not configured.",
      "configuration",
    );
  }

  let baseUrl: URL;

  try {
    baseUrl = new URL(configuredBaseUrl);
  } catch (cause) {
    throw new ApiRequestError(
      "The API base URL must be a valid absolute URL.",
      "configuration",
      undefined,
      { cause },
    );
  }

  if (baseUrl.protocol !== "http:" && baseUrl.protocol !== "https:") {
    throw new ApiRequestError(
      "The API base URL must use HTTP or HTTPS.",
      "configuration",
    );
  }

  let requestUrl: URL;

  try {
    requestUrl = new URL(
      path.replace(/^\/+/, ""),
      `${baseUrl.href.replace(/\/+$/, "")}/`,
    );
  } catch (cause) {
    throw new ApiRequestError(
      "The API request path is invalid.",
      "configuration",
      undefined,
      { cause },
    );
  }

  if (requestUrl.origin !== baseUrl.origin) {
    throw new ApiRequestError(
      "API request paths must use the configured API origin.",
      "configuration",
    );
  }

  return requestUrl;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", headers.get("Accept") ?? "application/json");

  let response: Response;

  try {
    response = await fetch(getApiUrl(path), {
      credentials: "include",
      ...init,
      headers,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") {
      throw cause;
    }

    if (cause instanceof TypeError) {
      throw new ApiRequestError(
        "Could not reach the API. Check the connection and try again.",
        "network",
        undefined,
        { cause },
      );
    }

    throw cause;
  }

  if (!response.ok) {
    let message = `The API request failed with status ${response.status}.`;

    try {
      const payload = (await response.json()) as {
        error?: { message?: string };
        message?: string;
      };
      const apiMessage = payload.error?.message ?? payload.message;
      if (typeof apiMessage === "string" && apiMessage.trim()) {
        message = apiMessage;
      }
    } catch {
      // Keep the status-based fallback when the error body is not JSON.
    }

    throw new ApiRequestError(message, "http", response.status);
  }

  try {
    return (await response.json()) as T;
  } catch (cause) {
    throw new ApiRequestError(
      "The API returned an invalid JSON response.",
      "invalid-response",
      response.status,
      { cause },
    );
  }
}
