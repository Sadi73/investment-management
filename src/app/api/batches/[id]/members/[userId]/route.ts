import { route, readJson, loadBatchFor, assertActive, ApiError, oid } from "@/lib/api";
import { UNIT_PAISA } from "@/lib/money";
import { BatchMember } from "@/lib/models";
import { memberPatchSchema } from "@/lib/schemas";

type P = { id: string; userId: string };

// Units are editable while the batch is Active (business decision).
export const PATCH = route<P>({ role: "admin" }, async (req, user, { id, userId }) => {
  const batch = await loadBatchFor(user, id);
  assertActive(batch);
  oid(userId, "Member");
  const { unitCount } = memberPatchSchema.parse(await readJson(req));
  const r = await BatchMember.updateOne(
    { batchId: id, userId },
    { unitCount, contributionAmount: unitCount * UNIT_PAISA },
  );
  if (!r.matchedCount) throw new ApiError(404, "Member not in batch");
  return { ok: true };
});

export const DELETE = route<P>({ role: "admin" }, async (_req, user, { id, userId }) => {
  const batch = await loadBatchFor(user, id);
  assertActive(batch);
  oid(userId, "Member");
  const r = await BatchMember.deleteOne({ batchId: id, userId });
  if (!r.deletedCount) throw new ApiError(404, "Member not in batch");
  return { ok: true };
});
