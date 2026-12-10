import bcrypt from "bcryptjs";
import { publicRoute, readJson, ApiError } from "@/lib/api";
import { createSession, hashToken } from "@/lib/auth";
import { Invitation, User } from "@/lib/models";
import { registerSchema } from "@/lib/schemas";

export const POST = publicRoute(async (req) => {
  const { token, name, password } = registerSchema.parse(await readJson(req));
  // Atomically claim the invitation so a token can only be used once.
  const inv = await Invitation.findOneAndUpdate(
    { tokenHash: hashToken(token), acceptedAt: null, expiresAt: { $gt: new Date() } },
    { acceptedAt: new Date() },
  );
  if (!inv) throw new ApiError(400, "Invitation is invalid, used or expired");
  try {
    const user = await User.create({
      name,
      email: inv.email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "member",
    });
    await createSession(String(user._id));
    return { id: String(user._id), name: user.name, email: user.email, role: user.role };
  } catch (e) {
    await Invitation.updateOne({ _id: inv._id }, { acceptedAt: null }); // release claim
    if ((e as { code?: number }).code === 11000) throw new ApiError(409, "An account with this email already exists");
    throw e;
  }
});
