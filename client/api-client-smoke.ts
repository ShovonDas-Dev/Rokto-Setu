import { ApiRequestError, apiRequest } from "./src/lib/api-client";

async function main() {
  const health = await apiRequest<{ status: string }>("/api/health");
  if (health.status !== "ok") {
    throw new Error("Unexpected health response.");
  }
  console.log("Frontend API client health check: passed.");

  try {
    await apiRequest("/api/does-not-exist");
    throw new Error("Expected an HTTP error.");
  } catch (error) {
    if (
      !(error instanceof ApiRequestError) ||
      error.kind !== "http" ||
      error.status !== 404
    ) {
      throw error;
    }
    console.log("Frontend API client HTTP error handling: passed.");
  }

  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:65432";
  try {
    await apiRequest("/api/health");
    throw new Error("Expected a network error.");
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.kind !== "network") {
      throw error;
    }
    console.log("Frontend API client network error handling: passed.");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
