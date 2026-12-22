
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

console.log("AUTH FILE LOADED v2");
const mongoUri =
  process.env.MONGODB_URI?.trim() ||
  "mongodb://127.0.0.1:27017/rokto-setu";

const secret = process.env.BETTER_AUTH_SECRET?.trim();

if (!secret) {
  throw new Error("BETTER_AUTH_SECRET must be set.");
}

const client = new MongoClient(mongoUri);

const db = client.db(
  process.env.MONGODB_DB_NAME?.trim() || undefined
);

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),

  secret,

  baseURL:
    process.env.BETTER_AUTH_URL?.trim() ||
    "http://localhost:3000",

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

      donorAvailability: {
        type: "string",
        defaultValue: "active",
        required: false,
        returned: true,
      },

      bloodGroup: {
        type: "string",
        required: false,
        returned: true,
      },

      district: {
        type: "string",
        required: false,
        returned: true,
      },

      upazila: {
        type: "string",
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

})
