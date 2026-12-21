import {
  Decimal128,
  MongoServerError,
  type Collection,
  type ObjectId,
  type WithId,
} from "mongodb";
import { getDb } from "../../config/mongo.js";
import { toObjectId } from "../donation-requests/donation-requests.service.js";
import type { SslcommerzVerificationResult } from "./funding.sslcommerz.js";

export const FUNDING_PROVIDER = {
  sslcommerz: "sslcommerz",
} as const;

export type FundingProvider =
  (typeof FUNDING_PROVIDER)[keyof typeof FUNDING_PROVIDER];

export type FundingDocument = {
  contributorUserId: string;
  amount: Decimal128;
  currency: string;
  provider: FundingProvider;
  providerTransactionId: string;
  fundedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type FundingRecord = WithId<FundingDocument>;

type FundingWriteCollection = Pick<
  Collection<FundingDocument>,
  "insertOne" | "findOne"
>;

type UserDocument = {
  _id: ObjectId;
  name?: string | null;
};

const COLLECTION_NAME = "funding";
const USER_COLLECTION_NAME = "user";

let collectionPromise: Promise<Collection<FundingDocument>> | null = null;
let userCollectionPromise: Promise<Collection<UserDocument>> | null = null;

async function getCollection(): Promise<Collection<FundingDocument>> {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const db = await getDb();
      const collection = db.collection<FundingDocument>(COLLECTION_NAME);

      await collection.createIndex({ fundedAt: -1 });
      await collection.createIndex({ contributorUserId: 1, fundedAt: -1 });
      await collection.createIndex(
        { provider: 1, providerTransactionId: 1 },
        {
          unique: true,
          partialFilterExpression: {
            providerTransactionId: { $type: "string" },
          },
        },
      );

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

export function toFundingContributionResponse(
  record: FundingRecord,
  contributorName: string,
) {
  return {
    id: record._id.toString(),
    contributorName,
    amount: record.amount.toString(),
    fundedAt: record.fundedAt.toISOString(),
  };
}

/**
 * Inserts a final contribution record only from a trusted server-side
 * SSLCommerz verification result. Browser-supplied payment data cannot produce
 * this type because only the adapter creates it.
 */
export async function createVerifiedContribution(
  verification: SslcommerzVerificationResult,
  collectionOverride?: FundingWriteCollection,
) {
  const contributorUserId = verification.contributorUserId?.trim() ?? "";
  const providerTransactionId = verification.providerTransactionId.trim();
  const currency = verification.currency.trim();

  if (
    verification.mode === "mock" ||
    verification.verified !== true ||
    contributorUserId.length === 0 ||
    providerTransactionId.length === 0 ||
    currency.length === 0 ||
    !Number.isInteger(verification.amount) ||
    verification.amount <= 0
  ) {
    throw new Error("Invalid or unverified SSLCommerz payment result.");
  }

  const collection = collectionOverride ?? (await getCollection());
  const now = new Date();

  const document: FundingDocument = {
    contributorUserId,
    amount: Decimal128.fromString(String(verification.amount)),
    currency,
    provider: FUNDING_PROVIDER.sslcommerz,
    providerTransactionId,
    fundedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await collection.insertOne(document);
    return { _id: result.insertedId, ...document };
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;

    const existing = await findFundingByProviderTransactionId(
      providerTransactionId,
      collectionOverride,
    );
    if (!existing) throw error;
    return existing;
  }
}

export async function findFundingByProviderTransactionId(
  providerTransactionId: string,
  collectionOverride?: FundingWriteCollection,
) {
  const collection = collectionOverride ?? (await getCollection());
  return collection.findOne({ providerTransactionId });
}

async function findUsersByIds(userIds: string[]) {
  const uniqueIds = [...new Set(userIds)];
  const objectIds = uniqueIds
    .map(toObjectId)
    .filter((id): id is NonNullable<typeof id> => id !== null);

  if (objectIds.length === 0) return [];

  const collection = await getUserCollection();
  return collection.find({ _id: { $in: objectIds } }).toArray();
}

export async function listContributions() {
  const collection = await getCollection();
  const contributions = await collection
    .find({ provider: FUNDING_PROVIDER.sslcommerz })
    .sort({ fundedAt: -1 })
    .toArray();
  const users = await findUsersByIds(
    contributions.map((record) => record.contributorUserId),
  );

  const namesById = new Map(
    users.map((user) => [
      user._id.toString(),
      user.name?.trim() || "Unknown supporter",
    ]),
  );

  return contributions.map((record) =>
    toFundingContributionResponse(
      record,
      namesById.get(record.contributorUserId) ?? "Unknown supporter",
    ),
  );
}

export async function getFundingSummary() {
  const collection = await getCollection();

  const results = await collection
    .aggregate<{
      _id: null;
      totalContributions: Decimal128 | null;
      supporterCount: number;
    }>([
      { $match: { provider: FUNDING_PROVIDER.sslcommerz } },
      {
        $group: {
          _id: null,
          totalContributions: { $sum: "$amount" },
          supporterCount: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const result = results[0];

  return {
    totalContributions: result?.totalContributions?.toString() ?? "0",
    supporterCount: result?.supporterCount ?? 0,
  };
}
