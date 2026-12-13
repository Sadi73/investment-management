import "server-only";
import mongoose from "mongoose";

// Cached on globalThis so dev hot reloads reuse one connection.
const globalForDb = globalThis as unknown as { mongooseConnection?: Promise<typeof mongoose> };

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");

  globalForDb.mongooseConnection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    return await globalForDb.mongooseConnection;
  } catch (error) {
    globalForDb.mongooseConnection = undefined; // let the next call retry
    throw error;
  }
}
