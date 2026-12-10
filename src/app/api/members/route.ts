import { route } from "@/lib/api";
import { Batch, BatchMember, User } from "@/lib/models";

export const GET = route({ role: "admin" }, async () => {
  const users = await User.find({ role: "member" }).sort({ createdAt: -1 }).select("-passwordHash").lean();
  const ms = await BatchMember.find().lean();
  const batches = await Batch.find().select("name status").lean();
  const bmap = new Map(batches.map((b) => [String(b._id), b]));
  return users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    status: u.status,
    createdAt: u.createdAt,
    memberships: ms
      .filter((m) => String(m.userId) === String(u._id))
      .map((m) => ({
        batchId: String(m.batchId),
        batchName: bmap.get(String(m.batchId))?.name ?? "?",
        batchStatus: bmap.get(String(m.batchId))?.status,
        unitCount: m.unitCount,
        contributionAmount: m.contributionAmount,
      })),
  }));
});
