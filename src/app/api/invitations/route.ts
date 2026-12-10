import { route, readJson, ApiError } from "@/lib/api";
import { newInviteToken } from "@/lib/auth";
import { Invitation, User } from "@/lib/models";
import { inviteSchema } from "@/lib/schemas";

const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

export const GET = route({ role: "admin" }, async () => {
  const list = await Invitation.find().sort({ createdAt: -1 }).limit(200).lean();
  const now = new Date();
  return list.map((i) => ({
    id: String(i._id),
    email: i.email,
    status: i.acceptedAt ? "accepted" : i.expiresAt < now ? "expired" : "pending",
    expiresAt: i.expiresAt,
    acceptedAt: i.acceptedAt,
    createdAt: i.createdAt,
  }));
});

export const POST = route({ role: "admin" }, async (req, user) => {
  const { email } = inviteSchema.parse(await readJson(req));
  if (await User.exists({ email })) throw new ApiError(409, "A user with this email already exists");
  // Expire any earlier pending invitations for this email.
  await Invitation.updateMany({ email, acceptedAt: null, expiresAt: { $gt: new Date() } }, { expiresAt: new Date() });
  const { token, hash } = newInviteToken();
  const inv = await Invitation.create({
    email,
    tokenHash: hash,
    invitedBy: user.id,
    expiresAt: new Date(Date.now() + EXPIRY_MS),
  });
  const base = process.env.APP_URL || new URL(req.url).origin;
  // The raw token is returned ONCE here; only its hash is stored.
  return { id: String(inv._id), email, expiresAt: inv.expiresAt, link: `${base}/register?token=${token}` };
});
