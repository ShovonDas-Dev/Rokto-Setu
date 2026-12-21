import {
  MongoServerError,
  ObjectId,
  type Collection,
  type WithId,
} from "mongodb";
import { getDb } from "../../config/mongo.js";
import { toObjectId } from "../donation-requests/donation-requests.service.js";

export const DONATION_RESPONSE_STATUS = {
  interested: "interested",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
} as const;

export type DonationResponseStatus =
  (typeof DONATION_RESPONSE_STATUS)[keyof typeof DONATION_RESPONSE_STATUS];

export type DonationResponseDocument = {
  requestId: string;
  donorUserId: string;
  donorName: string;
  donorEmail: string;
  status: DonationResponseStatus;
  countedAsDonation: boolean;
  confirmedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type DonationResponseRecord = WithId<DonationResponseDocument>;

type ResponseTimestampField = "confirmedAt" | "completedAt" | "cancelledAt";

type UserDocument = {
  _id: ObjectId;
  donationCount?: number;
  lastDonationDate?: Date | null;
};

const COLLECTION_NAME = "donationResponses";
const USER_COLLECTION_NAME = "user";

let collectionPromise: Promise<Collection<DonationResponseDocument>> | null = null;
let userCollectionPromise: Promise<Collection<UserDocument>> | null = null;

async function getCollection(): Promise<Collection<DonationResponseDocument>> {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const db = await getDb();
      const collection = db.collection<DonationResponseDocument>(COLLECTION_NAME);

      await collection.createIndex(
        { requestId: 1, donorUserId: 1 },
        { unique: true },
      );
      await collection.createIndex({ donorUserId: 1, createdAt: -1 });
      await collection.createIndex({ requestId: 1, status: 1 });

      return collection;
    })();
  }

  return collectionPromise;
}

async function getUserCollection(): Promise<Collection<UserDocument>> {
  if (!userCollectionPromise) {
    userCollectionPromise = (async () => {
      const db = await getDb();
      return db.collection<UserDocument>(USER_COLLECTION_NAME);
    })();
  }

  return userCollectionPromise;
}

export function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}

export function toDonationResponseResponse(record: DonationResponseRecord) {
  return {
    id: record._id.toString(),
    requestId: record.requestId,
    donorUserId: record.donorUserId,
    donorName: record.donorName,
    donorEmail: record.donorEmail,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function createDonationResponse(input: {
  requestId: string;
  donorUserId: string;
  donorName: string;
  donorEmail: string;
}) {
  const collection = await getCollection();
  const now = new Date();

  const document: DonationResponseDocument = {
    ...input,
    status: DONATION_RESPONSE_STATUS.interested,
    countedAsDonation: false,
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(document);
  return { _id: result.insertedId, ...document };
}

export async function findDonationResponses(
  filter: Partial<DonationResponseDocument>,
) {
  const collection = await getCollection();
  return collection.find(filter).sort({ createdAt: -1 }).toArray();
}

export async function findDonationResponseById(id: string) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOne({ _id: objectId });
}

export async function findDonationResponseByRequestAndDonor(
  requestId: string,
  donorUserId: string,
) {
  const collection = await getCollection();
  return collection.findOne({ requestId, donorUserId });
}

export async function transitionDonationResponseStatus(
  id: string,
  allowedStatuses: DonationResponseStatus[],
  nextStatus: DonationResponseStatus,
  extra: Partial<Pick<DonationResponseDocument, ResponseTimestampField>> = {},
) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOneAndUpdate(
    { _id: objectId, status: { $in: allowedStatuses } },
    {
      $set: {
        ...extra,
        status: nextStatus,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
}

export async function recordDonationCompletion(
  response: DonationResponseRecord,
): Promise<boolean> {
  const donorObjectId = toObjectId(response.donorUserId);
  if (!donorObjectId) return false;

  const collection = await getCollection();
  const claimed = await collection.findOneAndUpdate(
    {
      _id: response._id,
      countedAsDonation: { $ne: true },
    },
    {
      $set: {
        countedAsDonation: true,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!claimed) return false;

  const releaseClaim = () =>
    collection.updateOne(
      { _id: response._id, countedAsDonation: true },
      { $set: { countedAsDonation: false } },
    );

  try {
    const users = await getUserCollection();
    const result = await users.updateOne(
      { _id: donorObjectId },
      {
        $inc: { donationCount: 1 },
        $set: {
          lastDonationDate: response.completedAt ?? new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      await releaseClaim();
      return false;
    }

    return true;
  } catch (error) {
    await releaseClaim();
    throw error;
  }
}
