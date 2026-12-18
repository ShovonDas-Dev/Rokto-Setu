"use client";

import { useEffect, useState } from "react";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

type HealthResponse = {
  status: string;
};

type HealthCheckState =
  | { status: "checking" }
  | { status: "connected" }
  | { status: "error"; message: string };

export function BackendHealthCheck() {
  const [health, setHealth] = useState<HealthCheckState>({
    status: "checking",
  });

  useEffect(() => {
    const controller = new AbortController();

    void apiRequest<HealthResponse>("/api/health", {
      signal: controller.signal,
    })
      .then((response) => {
        if (response.status !== "ok") {
          throw new ApiRequestError(
            "The backend returned an unexpected health response.",
            "invalid-response",
            200,
          );
        }

        setHealth({ status: "connected" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setHealth({
          status: "error",
          message:
            error instanceof ApiRequestError
              ? error.message
              : "An unexpected error occurred while checking the backend.",
        });
      });

    return () => controller.abort();
  }, []);

  const message =
    health.status === "checking"
      ? "Checking connection..."
      : health.status === "connected"
        ? "Connected"
        : health.message;

  return (
    <p aria-live="polite" role="status">
      Backend status: {message}
    </p>
  );
}
