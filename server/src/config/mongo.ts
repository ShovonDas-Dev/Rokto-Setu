import { MongoClient, type Db } from "mongodb";

const mongoUri =
  process.env.MONGODB_URI?.trim() || "mongodb://127.0.0.1:27017/rokto-setu";
const dbName = process.env.MONGODB_DB_NAME?.trim() || undefined;

let clientPromise: Promise<MongoClient> | null = null;
let dbPromise: Promise<Db> | null = null;

async function getClient(): Promise<MongoClient> {
  if (!clientPromise) {
    const client = new MongoClient(mongoUri);
    clientPromise = client.connect().then(() => client);
  }

  return clientPromise;
}

export async function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = getClient().then((client) => client.db(dbName));
  }

  return dbPromise;
}
