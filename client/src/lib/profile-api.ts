import { ApiRequestError, apiRequest } from "@/lib/api-client";

export type UpdateProfilePayload = {
  name?: string;
  image?: string | null;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
};

export type ProfileUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role?: string | null;
  status?: string | null;
};

type UpdateProfileResponse = {
  user: ProfileUser;
};

export async function updateProfile(
  payload: UpdateProfilePayload,
): Promise<ProfileUser> {
  try {
    const result = await apiRequest<UpdateProfileResponse>("/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    return result.user;
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;

    throw new ApiRequestError(
      "Could not update your profile. Please try again.",
      "network",
      undefined,
      { cause: error },
    );
  }
}
