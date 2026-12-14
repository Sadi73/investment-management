"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { openInvitation } from "@/lib/invitation";
import { Invitation } from "@/lib/models/invitation";
import { User } from "@/lib/models/user";
import { createSession, destroySession } from "@/lib/session";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { registerSchema, type RegisterInput } from "@/lib/validations/member";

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

export async function registerMember(token: string, input: RegisterInput): Promise<{ error: string }> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success || typeof token !== "string") return { error: "Please check the form and try again" };
  const { name, password } = parsed.data;

  try {
    await connectDB();
    // Claim the invitation in one step so a link can't be used twice.
    const invitation = await Invitation.findOneAndUpdate(openInvitation(token), { acceptedAt: new Date() });
    if (!invitation) return { error: "This invitation is invalid, already used or expired" };

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      // The email comes from the invitation, never from the form.
      const user = await User.create({ name, email: invitation.email, passwordHash, role: "member" });
      await createSession(String(user._id));
    } catch (error) {
      await Invitation.updateOne({ _id: invitation._id }, { acceptedAt: null }); // release the claim
      throw error;
    }
  } catch (error) {
    console.error("Registration failed:", error);
    return { error: "Something went wrong. Please try again." };
  }

  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
