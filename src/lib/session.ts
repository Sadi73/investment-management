import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { connectDB } from "./db";
import { User } from "./models/user";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSessionToken, verifySessionToken } from "./session-token";

export async function createSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await signSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** The signed-in user, checked against the database. Cached for one request. */
export const getCurrentUser = cache(async () => {
  const userId = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user || user.status !== "active") return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
});

/** Call at the top of every protected page and server action. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** For admin-only pages and server actions. Members are sent to the dashboard. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}

/** For member-only pages. The admin is sent to the admin batch list. */
export async function requireMember() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/batches");
  return user;
}
