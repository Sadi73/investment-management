"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { hashToken, INVITATION_DAYS, newToken } from "@/lib/invitation";
import { Invitation } from "@/lib/models/invitation";
import { User } from "@/lib/models/user";
import { requireAdmin } from "@/lib/session";
import { inviteSchema, type InviteInput } from "@/lib/validations/member";

export async function inviteMember(input: InviteInput): Promise<{ error: string } | { link: string }> {
  const admin = await requireAdmin();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { error: "Enter a valid email address" };
  const { email } = parsed.data;

  if (await User.exists({ email })) return { error: "A user with this email already exists" };

  // Only the newest link for an email should work, so remove earlier unused ones.
  await Invitation.deleteMany({ email, acceptedAt: null });

  const token = newToken();
  await Invitation.create({
    email,
    tokenHash: hashToken(token),
    invitedBy: admin.id,
    expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000),
  });

  revalidatePath("/members");
  const origin = process.env.APP_URL || (await headers()).get("origin");
  return { link: `${origin}/register?token=${token}` };
}

export async function setMemberStatus(id: string, status: "active" | "disabled") {
  await requireAdmin();
  if (!isValidObjectId(id) || (status !== "active" && status !== "disabled")) return;

  // role filter: an admin account can't be disabled from here.
  await User.updateOne({ _id: id, role: "member" }, { status });
  revalidatePath("/members");
}
