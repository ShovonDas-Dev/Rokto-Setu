import { apiRequest } from "@/lib/api-client";
import { homeBloodCompatibility } from "@/data/home";
import type { DonationRequest } from "@/types/donation-request";

// Mirrors REST_DAYS in server/src/shared/constants.ts.
export const REST_DAYS = 120;

// A request is "open" while it still needs / is arranging a donor.
export const OPEN_REQUEST_STATUSES = [
  "pending",
  "approved",
  "inprogress",
] as const;

export type DonorAvailability = "available" | "resting" | "active";

export type DonationResponseStatus =
  | "interested"
  | "confirmed"
  | "completed"
  | "cancelled";

export type DonationResponse = {
  id: string;
  requestId: string;
  donorUserId: string;
  donorName: string;
  donorEmail: string;
  status: DonationResponseStatus;
  createdAt: string;
  updatedAt: string;
};

// A completed donation plus its request details (place / recipient).
export type MyDonation = {
  response: DonationResponse;
  request: DonationRequest | null;
};

export function isOpenRequest(status: string): boolean {
  return (OPEN_REQUEST_STATUSES as readonly string[]).includes(status);
}

// All requests created by the signed-in donor (newest first).
export async function getMyRequests(): Promise<DonationRequest[]> {
  const result = await apiRequest<{ requests: DonationRequest[] }>(
    "/api/donation-requests/my",
  );
  return result.requests;
}

export function todayString(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// A request is expired once its needed date has passed.
export function isExpiredRequest(request: DonationRequest): boolean {
  return request.donationDate < todayString();
}

// Counted as an "open request": still open and not past its needed date.
export function isCountableOpenRequest(request: DonationRequest): boolean {
  return isOpenRequest(request.status) && !isExpiredRequest(request);
}

// Request details, or null when they cannot be loaded.
export async function fetchRequestOrNull(
  requestId: string,
): Promise<DonationRequest | null> {
  try {
    const detail = await apiRequest<{ request: DonationRequest }>(
      `/api/donation-requests/${requestId}`,
    );
    return detail.request;
  } catch {
    return null;
  }
}

// Completed donations, with request details fetched for the 2 most recent.
export async function getMyDonations(limit = 2): Promise<MyDonation[]> {
  const responses = await getMyResponses();
  const completed = responses.filter(
    (response) => response.status === "completed",
  );
  const recent = completed.slice(0, limit);

  return Promise.all(
    recent.map(async (response) => ({
      response,
      request: await fetchRequestOrNull(response.requestId),
    })),
  );
}

// --- Donation responses (donations page) ---

// Responses on one of my requests (used by the "Donors for my requests" tab).
export async function getRequestResponses(
  requestId: string,
): Promise<DonationResponse[]> {
  const result = await apiRequest<{ responses: DonationResponse[] }>(
    `/api/donation-responses/request/${requestId}`,
  );
  return result.responses;
}

// All responses I have made (used by the "My responses" tab and counts).
export async function getMyResponses(): Promise<DonationResponse[]> {
  const result = await apiRequest<{ responses: DonationResponse[] }>(
    "/api/donation-responses/my",
  );
  return result.responses;
}

export async function confirmDonationResponse(
  responseId: string,
): Promise<void> {
  await apiRequest(`/api/donation-responses/${responseId}/confirm`, {
    method: "PATCH",
  });
}

export async function completeDonationResponse(
  responseId: string,
): Promise<void> {
  await apiRequest(`/api/donation-responses/${responseId}/complete`, {
    method: "PATCH",
  });
}

export async function cancelDonationResponse(
  responseId: string,
): Promise<void> {
  await apiRequest(`/api/donation-responses/${responseId}/cancel`, {
    method: "PATCH",
  });
}

// Public open requests that match the donor's blood group and are not past.
export async function getUrgentRequests(
  bloodGroup: string | null | undefined,
): Promise<DonationRequest[]> {
  const result = await apiRequest<{ requests: DonationRequest[] }>(
    "/api/donation-requests/open",
  );

  if (!bloodGroup) return [];

  const compatibility =
    homeBloodCompatibility[
      bloodGroup as keyof typeof homeBloodCompatibility
    ];
  if (!compatibility) return [];

  const today = todayString();
  return result.requests.filter(
    (request) =>
      (compatibility.donate as readonly string[]).includes(
        request.bloodGroup,
      ) && request.donationDate >= today,
  );
}

// Save the donor's availability choice through the API.
export async function updateAvailability(
  donorAvailability: DonorAvailability,
): Promise<void> {
  await apiRequest<{ user: unknown }>("/api/users/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ donorAvailability }),
  });
}

// Rest-period helpers (same REST_DAYS rule as the server).
export function getNextEligibleDate(
  lastDonationDate: string | Date | null | undefined,
): Date | null {
  if (!lastDonationDate) return null;

  const lastDonation = new Date(lastDonationDate);
  if (Number.isNaN(lastDonation.getTime())) return null;

  const eligible = new Date(lastDonation);
  eligible.setDate(eligible.getDate() + REST_DAYS);
  return eligible;
}

export function getDaysRemaining(
  lastDonationDate: string | Date | null | undefined,
): number {
  const eligible = getNextEligibleDate(lastDonationDate);
  if (!eligible) return 0;

  const msLeft = eligible.getTime() - Date.now();
  if (msLeft <= 0) return 0;
  return Math.ceil(msLeft / (1000 * 60 * 60 * 24));
}

export function isInRestPeriod(
  lastDonationDate: string | Date | null | undefined,
): boolean {
  return getNextEligibleDate(lastDonationDate) !== null && getDaysRemaining(lastDonationDate) > 0;
}
