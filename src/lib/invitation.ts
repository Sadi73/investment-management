import "server-only";
import { createHash, randomBytes } from "crypto";
import { connectDB } from "./db";
import { Invitation } from "./models/invitation";

export const INVITATION_DAYS = 7;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

/** Matches an invitation that is neither used nor expired. */
export function openInvitation(token: string) {
  return { tokenHash: hashToken(token), acceptedAt: null, expiresAt: { $gt: new Date() } };
}

export async function findOpenInvitation(token: string) {
  await connectDB();
  return Invitation.findOne(openInvitation(token)).lean();
}
