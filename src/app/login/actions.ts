"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/user";
import { createSession } from "@/lib/session";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

// Compared when no user matches, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 12);

export async function login(input: LoginInput): Promise<{ error: string }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid email or password" };
  const { email, password } = parsed.data;

  try {
    await connectDB();
    const user = await User.findOne({ email }).lean();
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordMatches || user.status !== "active") {
      return { error: "Invalid email or password" };
    }
    await createSession(String(user._id));
  } catch (error) {
    console.error("Login failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  redirect("/"); // outside try: redirect works by throwing
}
