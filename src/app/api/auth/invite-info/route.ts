import { publicRoute, ApiError } from "@/lib/api";
import { hashToken } from "@/lib/auth";
import { Invitation } from "@/lib/models";

export const GET = publicRoute(async (req) => {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const inv = await Invitation.findOne({ tokenHash: hashToken(token) }).lean();
  if (!inv || inv.acceptedAt || inv.expiresAt < new Date()) {
    throw new ApiError(404, "Invitation is invalid, used or expired");
  }
  return { email: inv.email };
});
