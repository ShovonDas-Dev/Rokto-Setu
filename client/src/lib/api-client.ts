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

function getApiUrl(path: string): URL {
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
    response = await fetch(getApiUrl(path), { ...init, headers });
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
    throw new ApiRequestError(
      `The API request failed with status ${response.status}.`,
      "http",
      response.status,
    );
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
