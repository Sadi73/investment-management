"use server";

import { isValidObjectId, type Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { Batch } from "@/lib/models/batch";
import { BatchMember } from "@/lib/models/batch-member";
import { Contribution } from "@/lib/models/contribution";
import { User } from "@/lib/models/user";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";
import {
  batchMemberSchema,
  batchSchema,
  contributionSchema,
  type BatchInput,
  type BatchMemberInput,
  type ContributionInput,
} from "@/lib/validations/batch";

type Result = { error: string } | { ok: true };

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toCents = (amount: number) => Math.round(amount * 100);

export async function createBatch(input: BatchInput): Promise<{ error: string } | { id: string }> {
  const admin = await requireAdmin();
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, type, unitAmount, startDate } = parsed.data;

  await connectDB();
  const batch = await Batch.create({
    name,
    type,
    unitAmount: type === "fund" ? unitAmount : null,
    startDate: toDate(startDate),
    createdBy: admin.id,
  });
  revalidatePath("/batches");
  return { id: String(batch._id) };
}

export async function addBatchMember(batchId: string, input: BatchMemberInput): Promise<Result> {
  await requireAdmin();
  const parsed = batchMemberSchema.safeParse(input);
  if (!isValidObjectId(batchId) || !parsed.success || !isValidObjectId(parsed.data.userId)) {
    return { error: parsed.success ? "Invalid request" : parsed.error.issues[0].message };
  }
  const { userId, units } = parsed.data;

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: "Batch not found" };
  if (batch.status === "closed") return { error: "This batch is closed" };
  if (!(await User.exists({ _id: userId, role: "member" }))) return { error: "Member not found" };

  if (batch.type === "individual") {
    if (units !== 1) return { error: "An individual batch has exactly 1 unit" };
    if (await BatchMember.exists({ batch: batchId })) return { error: "An individual batch has only one member" };
  }
  if (await BatchMember.exists({ batch: batchId, user: userId })) return { error: "This member is already in the batch" };

  await BatchMember.create({ batch: batchId, user: userId, units });
  revalidatePath(`/batches/${batchId}`);
  return { ok: true };
}

export async function updateMemberUnits(batchId: string, userId: string, units: number): Promise<Result> {
  await requireAdmin();
  if (!isValidObjectId(batchId) || !isValidObjectId(userId) || !Number.isInteger(units) || units < 1 || units > 1000) {
    return { error: "Invalid request" };
  }
  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch || batch.status === "closed") return { error: "Batch not found or closed" };
  if (batch.type === "individual") return { error: "An individual batch has exactly 1 unit" };

  // Fewer units must still cover what the member has already paid.
  const paid = await Contribution.find({ batch: batchId, user: userId }).select("amount").lean();
  const paidCents = toCents(paid.reduce((sum, c) => sum + c.amount, 0));
  if (batch.unitAmount && units * toCents(batch.unitAmount) < paidCents) {
    return { error: `This member has already paid ${formatMoney(paidCents / 100)}, which needs more units` };
  }

  await BatchMember.updateOne({ batch: batchId, user: userId }, { units });
  revalidatePath(`/batches/${batchId}`);
  return { ok: true };
}


/**
 * Fund rule: a member pays in whole units, and never more than units × unit price in total.
 * To pay more, the admin first gives the member another unit. Individual batches accept any amount.
 */
async function checkFundDeposit(
  batch: { _id: Types.ObjectId; type: string; unitAmount?: number | null },
  userId: string,
  amount: number,
): Promise<string | null> {
  if (batch.type !== "fund" || !batch.unitAmount) return null;
  const unitCents = toCents(batch.unitAmount);

  if (toCents(amount) % unitCents !== 0) return `A deposit must be a multiple of ${formatMoney(batch.unitAmount)} (one unit)`;

  const membership = await BatchMember.findOne({ batch: batch._id, user: userId }).lean();
  const paid = await Contribution.find({ batch: batch._id, user: userId }).select("amount").lean();
  const dueCents = (membership?.units ?? 0) * unitCents - toCents(paid.reduce((sum, c) => sum + c.amount, 0));

  if (dueCents <= 0) return `This member has already paid for all ${membership?.units} unit(s). Add another unit first.`;
  if (toCents(amount) > dueCents) return `Only ${formatMoney(dueCents / 100)} is still due from this member`;
  return null;
}

export async function recordContribution(batchId: string, input: ContributionInput): Promise<Result> {
  const admin = await requireAdmin();
  const parsed = contributionSchema.safeParse(input);
  if (!isValidObjectId(batchId) || !parsed.success || !isValidObjectId(parsed.data.userId)) {
    return { error: parsed.success ? "Invalid request" : parsed.error.issues[0].message };
  }
  const { userId, amount, date, note } = parsed.data;

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: "Batch not found" };
  if (batch.status === "closed") return { error: "This batch is closed" };
  if (!(await BatchMember.exists({ batch: batchId, user: userId }))) return { error: "That person is not in this batch" };

  const problem = await checkFundDeposit(batch, userId, amount);
  if (problem) return { error: problem };

  await Contribution.create({
    batch: batchId,
    user: userId,
    amount: Math.round(amount * 100) / 100,
    date: toDate(date),
    note: note ?? "",
    recordedBy: admin.id,
  });
  revalidatePath(`/batches/${batchId}`);
  revalidatePath("/batches");
  return { ok: true };
}

export async function deleteContribution(batchId: string, contributionId: string) {
  await requireAdmin();
  if (!isValidObjectId(batchId) || !isValidObjectId(contributionId)) return;
  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch || batch.status === "closed") return;

  await Contribution.deleteOne({ _id: contributionId, batch: batchId });
  revalidatePath(`/batches/${batchId}`);
  revalidatePath("/batches");
}
