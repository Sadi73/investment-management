import mongoose from "mongoose";

const g = globalThis as unknown as {
  _mongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};
const cached = (g._mongoose ??= { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  // Some networks/ISPs break SRV lookups for mongodb+srv:// URIs; allow overriding DNS servers.
  if (process.env.DNS_SERVERS) {
    (await import("dns")).setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
  }
  cached.promise ??=mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }
  return cached.conn;
}
