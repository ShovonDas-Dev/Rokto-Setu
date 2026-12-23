import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const mongoUri =
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/rokto-setu";

const client = new MongoClient(mongoUri);
const db = client.db(
  process.env.MONGODB_DB_NAME?.trim() || undefined,
);

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    "https://rokto-setu-alpha.vercel.app",
    "http://localhost:3000",
  ],
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "donor",
        required: false,
        returned: true,
      },
      status: {
        type: "string",
        defaultValue: "active",
        required: false,
        returned: true,
      },
      bloodGroup: { type: "string", required: false, returned: true },
      district: { type: "string", required: false, returned: true },
      upazila: { type: "string", required: false, returned: true },
      // Must mirror server/src/config/auth.ts so get-session returns them.
      donorAvailability: {
        type: "string",
        defaultValue: "active",
        required: false,
        returned: true,
      },
      donationCount: {
        type: "number",
        defaultValue: 0,
        required: false,
        returned: true,
      },
      lastDonationDate: {
        type: "date",
        required: false,
        returned: true,
      },
    },
  },
});