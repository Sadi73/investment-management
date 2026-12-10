// Usage: npm run seed   (reads .env.local)
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db";
import { User } from "../src/lib/models";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ chars)");
  await connectDB();
  await User.syncIndexes();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
  } else {
    await User.create({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
    });
    console.log(`Admin created: ${email}`);
  }
  const { Batch, BatchMember, Purchase, Sale, Invitation } = await import("../src/lib/models");
  await Promise.all([Batch, BatchMember, Purchase, Sale, Invitation].map((m) => m.syncIndexes()));
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
