import type { Collection, ObjectId, WithId } from "mongodb";
import { getDb } from "../../config/mongo.js";
import { toObjectId } from "../donation-requests/donation-requests.service.js";

export const USER_ROLE = {
  donor: "donor",
  volunteer: "volunteer",
  admin: "admin",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const ASSIGNABLE_USER_ROLE = {
  donor: "donor",
  volunteer: "volunteer",
} as const;

export type AssignableUserRole =
  (typeof ASSIGNABLE_USER_ROLE)[keyof typeof ASSIGNABLE_USER_ROLE];

export const USER_STATUS = {
  active: "active",
  blocked: "blocked",
} as const;

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];

export type UserDocument = {
  _id: ObjectId;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  status?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

export type UserRecord = WithId<UserDocument>;

export type UserResponse = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: string | null;
  district: string | null;
  upazila: string | null;
};

const COLLECTION_NAME = "user";
let collectionPromise: Promise<Collection<UserDocument>> | null = null;

async function getCollection(): Promise<Collection<UserDocument>> {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const db = await getDb();
      return db.collection<UserDocument>(COLLECTION_NAME);
    })();
  }

  return collectionPromise;
}

function normalizeText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function normalizeUserRole(value: unknown): UserRole {
  if (value === USER_ROLE.volunteer || value === USER_ROLE.admin) {
    return value;
  }

  // "user" is the legacy stored name for the default donor role.
  return USER_ROLE.donor;
}

export function normalizeUserStatus(value: unknown): UserStatus {
  return value === USER_STATUS.blocked ? USER_STATUS.blocked : USER_STATUS.active;
}

export function toUserResponse(user: UserRecord): UserResponse {
  return {
    id: user._id.toString(),
    name: normalizeText(user.name) ?? "",
    email: normalizeText(user.email) ?? "",
    image: normalizeText(user.image),
    role: normalizeUserRole(user.role),
    status: normalizeUserStatus(user.status),
    bloodGroup: normalizeText(user.bloodGroup),
    district: normalizeText(user.district),
    upazila: normalizeText(user.upazila),
  };
}

export async function listUsers(): Promise<UserResponse[]> {
  const collection = await getCollection();
  const users = await collection
    .find(
      {},
      {
        projection: {
          _id: 1,
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          status: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
          createdAt: 1,
        },
      },
    )
    .sort({ createdAt: -1, _id: -1 })
    .toArray();

  return users.map(toUserResponse);
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const collection = await getCollection();
  return collection.findOne({ _id: objectId });
}

export async function updateUserStatus(
  id: string,
  status: UserStatus,
): Promise<UserRecord | null> {
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const collection = await getCollection();
  return collection.findOneAndUpdate(
    { _id: objectId },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function updateUserRole(
  id: string,
  role: AssignableUserRole,
): Promise<UserRecord | null> {
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const collection = await getCollection();
  return collection.findOneAndUpdate(
    { _id: objectId },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
