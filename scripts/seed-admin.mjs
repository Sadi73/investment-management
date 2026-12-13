// Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD. Usage: npm run seed
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../src/lib/models/user.ts";

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

if (!MONGODB_URI || !ADMIN_EMAIL || (ADMIN_PASSWORD?.length ?? 0) < 6) {
  console.error("Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD (6+ characters) in .env.local");
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);
try {
  await User.syncIndexes();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) {
    console.log(`Already exists, nothing changed: ${email}`);
  } else {
    await User.create({
      name: ADMIN_NAME || "Admin",
      email,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: "admin",
    });
    console.log(`Admin created: ${email}`);
  }
} finally {
  await mongoose.disconnect();
}
