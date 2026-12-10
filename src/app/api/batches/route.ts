import { route, readJson, ApiError, oid } from "@/lib/api";
import { batchEnd } from "@/lib/dates";
import { batchSummary } from "@/lib/finance";
import { UNIT_PAISA } from "@/lib/money";
import { Batch, BatchMember, User } from "@/lib/models";
import { batchCreateSchema } from "@/lib/schemas";

export const GET = route({}, async (_req, user) => {
  let batches;
  if (user.role === "admin") {
    batches = await Batch.find().sort({ startDate: -1 }).lean();
  } else {
    const mine = await BatchMember.find({ userId: user.id }).select("batchId").lean();
    batches = await Batch.find({ _id: { $in: mine.map((m) => m.batchId) } })
      .sort({ startDate: -1 })
      .lean();
  }
  return Promise.all(
    batches.map(async (b) => {
      const id = String(b._id);
      const s = await batchSummary(id);
      const me = user.role === "member" ? await BatchMember.findOne({ batchId: id, userId: user.id }).lean() : null;
      return {
        id,
        name: b.name,
        startDate: b.startDate,
        endDate: b.endDate,
        status: b.status,
        memberCount: s.allocations.length,
        totalUnits: s.totalUnits,
        totalContribution: s.totalContribution,
        realizedNet: s.realizedNet,
        unsoldInventoryCost: s.unsoldInventoryCost,
        myUnits: me?.unitCount ?? null,
        myContribution: me?.contributionAmount ?? null,
        myResult: me ? (s.allocations.find((a) => a.userId === user.id)?.share ?? 0) : null,
      };
    }),
  );
});

export const POST = route({ role: "admin" }, async (req) => {
  const body = batchCreateSchema.parse(await readJson(req));
  const ids = body.members.map((m) => m.userId);
  ids.forEach((i) => oid(i, "Member"));
  if (new Set(ids).size !== ids.length) throw new ApiError(400, "A member can only be added once per batch");
  if (ids.length) {
    const count = await User.countDocuments({ _id: { $in: ids }, role: "member", status: "active" });
    if (count !== ids.length) throw new ApiError(400, "One or more selected members are not registered");
  }
  const batch = await Batch.create({
    name: body.name,
    startDate: body.startDate,
    endDate: batchEnd(body.startDate),
  });
  if (body.members.length) {
    await BatchMember.insertMany(
      body.members.map((m) => ({
        batchId: batch._id,
        userId: m.userId,
        unitCount: m.unitCount,
        contributionAmount: m.unitCount * UNIT_PAISA,
      })),
    );
  }
  return { id: String(batch._id) };
});
