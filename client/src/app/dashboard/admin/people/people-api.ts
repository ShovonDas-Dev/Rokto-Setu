import { ApiRequestError, apiRequest } from "@/lib/api-client";

export type CommunityRole = "donor" | "volunteer" | "admin";
export type CommunityStatus = "active" | "blocked";
export type EditableCommunityRole = "donor" | "volunteer";

export type CommunityUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: CommunityRole;
  status: CommunityStatus;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
};

function parseNullableText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function parseRole(value: unknown): CommunityRole {
  if (value === "admin" || value === "volunteer") return value;
  return "donor";
}

function parseStatus(value: unknown): CommunityStatus {
  return value === "blocked" ? "blocked" : "active";
}

function toCommunityUser(value: unknown): CommunityUser | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;

  return {
    id: raw.id,
    name: typeof raw.name === "string" ? raw.name.trim() : "",
    email: typeof raw.email === "string" ? raw.email.trim() : "",
    image: parseNullableText(raw.image),
    role: parseRole(raw.role),
    status: parseStatus(raw.status),
    bloodGroup: parseNullableText(raw.bloodGroup),
    district: parseNullableText(raw.district),
    upazila: parseNullableText(raw.upazila),
  };
}

export async function getCommunityUsers(): Promise<CommunityUser[]> {
  const result = await apiRequest<{ users?: unknown }>("/api/users", {
    cache: "no-store",
  });

  if (!Array.isArray(result.users)) {
    throw new ApiRequestError(
      "The API returned an unexpected users response.",
      "invalid-response",
    );
  }

  return result.users
    .map(toCommunityUser)
    .filter((user): user is CommunityUser => user !== null);
}

async function updateCommunityUser(
  path: string,
  payload: Record<string, string>,
): Promise<CommunityUser> {
  const result = await apiRequest<{ user?: unknown }>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const user = toCommunityUser(result.user);

  if (!user) {
    throw new ApiRequestError(
      "The API returned an unexpected user response.",
      "invalid-response",
    );
  }

  return user;
}

export function updateCommunityUserStatus(
  userId: string,
  status: CommunityStatus,
): Promise<CommunityUser> {
  return updateCommunityUser(
    `/api/users/${encodeURIComponent(userId)}/status`,
    { status },
  );
}

export function updateCommunityUserRole(
  userId: string,
  role: EditableCommunityRole,
): Promise<CommunityUser> {
  return updateCommunityUser(
    `/api/users/${encodeURIComponent(userId)}/role`,
    { role },
  );
}
