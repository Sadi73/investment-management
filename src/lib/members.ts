import "server-only";
import { connectDB } from "./db";
import { Invitation } from "./models/invitation";
import { User } from "./models/user";

const date = (value: Date) => value.toISOString().slice(0, 10);

export async function listMembers() {
  await connectDB();
  const users = await User.find({ role: "member" }).sort({ createdAt: -1 }).lean();
  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
    status: user.status,
    // Records added outside the app may have no createdAt; the id also carries the creation time.
    joined: date(user.createdAt ?? user._id.getTimestamp()),
  }));
}

/** Invitations nobody has accepted yet. */
export async function listPendingInvitations() {
  await connectDB();
  const invitations = await Invitation.find({ acceptedAt: null }).sort({ createdAt: -1 }).limit(50).lean();
  const now = new Date();
  return invitations.map((invitation) => ({
    id: String(invitation._id),
    email: invitation.email,
    expired: invitation.expiresAt <= now,
    expires: date(invitation.expiresAt),
  }));
}
