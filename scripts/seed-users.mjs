// Adds sample members for local testing. Usage: npm run seed:users
// Every one of them gets the password below: never run this against a live database.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../src/lib/models/user.ts";

const PASSWORD = "123456";

const USERS = [
  { name: "Tony Stark", email: "tony@example.com" },
  { name: "Bruce Wayne", email: "bruce@example.com" },
  { name: "Clark Kent", email: "clark@example.com" },
  { name: "Diana Prince", email: "diana@example.com" },
  { name: "Peter Parker", email: "peter@example.com" },
  { name: "Steve Rogers", email: "steve@example.com" },
  { name: "Natasha Romanoff", email: "natasha@example.com" },
  { name: "Barry Allen", email: "barry@example.com" },
  { name: "Wanda Maximoff", email: "wanda@example.com" },
  { name: "Arthur Curry", email: "arthur@example.com" },
];

const { MONGODB_URI } = process.env;
if (!MONGODB_URI) {
  console.error("Set MONGODB_URI in .env.local");
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);
try {
  await User.syncIndexes();
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  for (const { name, email } of USERS) {
    // Existing accounts are left exactly as they are, so running this twice is safe.
    if (await User.exists({ email })) {
      console.log(`Already exists, skipped: ${email}`);
      continue;
    }
    await User.create({ name, email, passwordHash, role: "member" });
    console.log(`Member created: ${email}`);
  }
} finally {
  await mongoose.disconnect();
}
