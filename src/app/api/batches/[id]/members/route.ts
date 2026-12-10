import { route, readJson, loadBatchFor, assertActive, ApiError, oid } from "@/lib/api";
import { UNIT_PAISA } from "@/lib/money";
import { BatchMember, User } from "@/lib/models";
import { memberAddSchema } from "@/lib/schemas";

export const POST = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  const batch = await loadBatchFor(user, id);
  assertActive(batch);
  const { userId, unitCount } = memberAddSchema.parse(await readJson(req));
  oid(userId, "Member");
  if (!(await User.exists({ _id: userId, role: "member", status: "active" }))) {
    throw new ApiError(400, "Selected user is not a registered member");
  }
  if (await BatchMember.exists({ batchId: id, userId })) {
    throw new ApiError(409, "Member is already in this batch");
  }
  await BatchMember.create({ batchId: id, userId, unitCount, contributionAmount: unitCount * UNIT_PAISA });
  return { ok: true };
});
