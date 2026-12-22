import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "../../config/mongo.js";

export const DONATION_REQUEST_STATUS = {
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
  inprogress: "inprogress",
  done: "done",
  canceled: "canceled",
} as const;

export type DonationRequestStatus =
  (typeof DONATION_REQUEST_STATUS)[keyof typeof DONATION_REQUEST_STATUS];

export type DonationRequestDocument = {
  requesterUserId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type DonationRequestRecord = WithId<DonationRequestDocument>;

const COLLECTION_NAME = "donationRequests";
let collectionPromise: Promise<Collection<DonationRequestDocument>> | null = null;

async function getCollection(): Promise<Collection<DonationRequestDocument>> {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const db = await getDb();
      const collection = db.collection<DonationRequestDocument>(COLLECTION_NAME);

      await collection.createIndex({ requesterUserId: 1, createdAt: -1 });
      await collection.createIndex({ status: 1, createdAt: -1 });

      return collection;
    })();
  }

  return collectionPromise;
}

export function toObjectId(id: string): ObjectId | null {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

export function toDonationRequestResponse(record: DonationRequestRecord) {
  return {
    id: record._id.toString(),
    requesterUserId: record.requesterUserId,
    requesterName: record.requesterName,
    requesterEmail: record.requesterEmail,
    recipientName: record.recipientName,
    district: record.district,
    upazila: record.upazila,
    hospitalName: record.hospitalName,
    fullAddress: record.fullAddress,
    bloodGroup: record.bloodGroup,
    donationDate: record.donationDate,
    donationTime: record.donationTime,
    requestMessage: record.requestMessage,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function createDonationRequest(input: {
  requesterUserId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}) {
  const collection = await getCollection();
  const now = new Date();

  const document: DonationRequestDocument = {
    ...input,
    status: DONATION_REQUEST_STATUS.pending,
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(document);
  return { _id: result.insertedId, ...document };
}

export async function findDonationRequests(filter: Partial<DonationRequestDocument>) {
  const collection = await getCollection();
  return collection.find(filter).sort({ createdAt: -1 }).toArray();
}

export async function findDonationRequestById(id: string) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOne({ _id: objectId });
}

export async function updateDonationRequestById(
  id: string,
  update: Partial<
    Pick<
      DonationRequestDocument,
      | "recipientName"
      | "district"
      | "upazila"
      | "hospitalName"
      | "fullAddress"
      | "bloodGroup"
      | "donationDate"
      | "donationTime"
      | "requestMessage"
      | "status"
    >
  >,
) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOneAndUpdate(
    { _id: objectId },
    { $set: { ...update, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function transitionDonationRequestStatus(
  id: string,
  requesterUserId: string,
  allowedStatuses: DonationRequestStatus[],
  nextStatus: DonationRequestStatus,
) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOneAndUpdate(
    {
      _id: objectId,
      requesterUserId,
      status: { $in: allowedStatuses },
    },
    { $set: { status: nextStatus, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function deleteDonationRequestById(id: string) {
  const collection = await getCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  return collection.findOneAndDelete({ _id: objectId });
}
