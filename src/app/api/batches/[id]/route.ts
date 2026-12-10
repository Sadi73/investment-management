import { route, readJson, loadBatchFor } from "@/lib/api";
import { batchSummary } from "@/lib/finance";
import { BatchMember, User } from "@/lib/models";
import { batchPatchSchema } from "@/lib/schemas";

export const GET = route<{ id: string }>({}, async (_req, user, { id }) => {
  const batch = await loadBatchFor(user, id);
  const summary = await batchSummary(id);
  const members = await BatchMember.find({ batchId: id }).lean();
  const users = await User.find({ _id: { $in: members.map((m) => m.userId) } })
    .select("name email")
    .lean();
  const umap = new Map(users.map((u) => [String(u._id), u]));
  const rows = members.map((m) => {
    const uid = String(m.userId);
    return {
      userId: uid,
      name: umap.get(uid)?.name ?? "?",
      // email only for admin
      email: user.role === "admin" ? umap.get(uid)?.email : undefined,
      unitCount: m.unitCount,
      contributionAmount: m.contributionAmount,
      share: summary.allocations.find((a) => a.userId === uid)?.share ?? 0,
    };
  });
  const { allocations: _a, ...totals } = summary;
  void _a;
  return {
    batch: {
      id,
      name: batch.name,
      startDate: batch.startDate,
      endDate: batch.endDate,
      status: batch.status,
    },
    summary: totals,
    members: rows,
    me: rows.find((r) => r.userId === user.id) ?? null,
  };
});

export const PATCH = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  const batch = await loadBatchFor(user, id);
  const body = batchPatchSchema.parse(await readJson(req));
  if (body.name !== undefined) batch.name = body.name;
  // Completed is read-only but can be reopened; unsold stock is allowed at close time.
  if (body.status !== undefined) batch.status = body.status;
  await batch.save();
  return { ok: true };
});
