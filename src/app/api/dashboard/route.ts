import { route } from "@/lib/api";
import { batchSummary } from "@/lib/finance";
import { Batch, BatchMember, User } from "@/lib/models";

export const GET = route({ role: "admin" }, async () => {
  const [members, batches] = await Promise.all([
    User.countDocuments({ role: "member", status: "active" }),
    Batch.find().lean(),
  ]);
  const sums = await Promise.all(batches.map((b) => batchSummary(String(b._id))));
  const add = (f: (s: (typeof sums)[number]) => number) => sums.reduce((a, s) => a + f(s), 0);
  return {
    members,
    batches: batches.length,
    activeBatches: batches.filter((b) => b.status === "active").length,
    totalContribution: add((s) => s.totalContribution ?? 0),
    purchaseAmount: add((s) => s.purchaseAmount),
    sellingAmount: add((s) => s.sellingAmount),
    purchaseCount: add((s) => s.purchaseCount),
    saleCount: add((s) => s.saleCount),
    totalCommission: add((s) => s.totalCommission),
    realizedNet: add((s) => s.realizedNet),
    unsoldInventoryCost: add((s) => s.unsoldInventoryCost),
    unsoldCount: add((s) => s.unsoldCount),
    memberships: await BatchMember.countDocuments(),
  };
});
