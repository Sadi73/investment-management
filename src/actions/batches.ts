"use server";

import { isValidObjectId, Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { batchLocks } from "@/lib/batch-rules";
import { cashBalance } from "@/lib/batches";
import { connectDB } from "@/lib/db";
import { Batch } from "@/lib/models/batch";
import { BatchMember } from "@/lib/models/batch-member";
import { Contribution } from "@/lib/models/contribution";
import { Trade } from "@/lib/models/trade";
import { User } from "@/lib/models/user";
import { Withdrawal } from "@/lib/models/withdrawal";
import { requireAdmin } from "@/lib/session";
import { buildLots, cashEffect, round, type TradeLike } from "@/lib/trades";
import { formatMoney } from "@/lib/utils";
import {
  batchMemberSchema,
  batchSchema,
  contributionSchema,
  tradeSchema,
  type BatchInput,
  type BatchMemberInput,
  type ContributionInput,
  type TradeInput,
  type WithdrawalInput,
} from "@/lib/validations/batch";

type Result = { error: string } | { ok: true };

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toCents = (amount: number) => Math.round(amount * 100);
/** A percentage keeps up to 4 decimals, a fixed amount 2. */
const commission = (type: "percent" | "fixed", value: number) =>
  type === "percent" ? Math.round(value * 10_000) / 10_000 : Math.round(value * 100) / 100;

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

/** Change a batch's details. What has money or trades behind it stays as it is (see batchLocks). */
export async function updateBatch(batchId: string, input: BatchInput): Promise<Result> {
  await requireAdmin();
  const parsed = batchSchema.safeParse(input);
  if (!isValidObjectId(batchId) || !parsed.success) {
    return { error: parsed.success ? "Invalid request" : parsed.error.issues[0].message };
  }
  const { name, type, startDate } = parsed.data;
  const unitAmount = type === "fund" ? parsed.data.unitAmount : null;

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: "Batch not found" };
  if (batch.status === "closed") return { error: "This batch is closed" };

  const filter = { batch: batchId };
  const [memberCount, deposits, payouts, trades] = await Promise.all([
    BatchMember.countDocuments(filter),
    Contribution.find(filter).select("date").lean(),
    Withdrawal.find(filter).select("date").lean(),
    Trade.find(filter).select("date").lean(),
  ]);
  const day = (row: { date: Date }) => row.date.toISOString().slice(0, 10);
  const locks = batchLocks({ type: batch.type, memberCount, moneyDates: [...deposits, ...payouts].map(day), tradeDates: trades.map(day) });

  if (type !== batch.type && locks.type) return { error: locks.type };
  if (type === batch.type && unitAmount !== (batch.unitAmount ?? null) && locks.unitAmount) return { error: locks.unitAmount };
  // Only when the date is being changed: an older record must not block editing the name.
  if (locks.latestStart && startDate !== day({ date: batch.startDate }) && startDate > locks.latestStart) {
    return { error: `The start date cannot be after the first record of this batch (${locks.latestStart})` };
  }

  await Batch.updateOne({ _id: batchId }, { name, type, unitAmount, startDate: toDate(startDate) });
  // An individual batch always has exactly 1 unit.
  if (type === "individual") await BatchMember.updateMany(filter, { units: 1 });
  refresh();
  return { ok: true };
}

/** Adds one or more members, each with the same number of units. Nothing is added if any of them is invalid. */
export async function addBatchMember(batchId: string, input: BatchMemberInput): Promise<Result> {
  await requireAdmin();
  const parsed = batchMemberSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { units } = parsed.data;
  const userIds = [...new Set(parsed.data.userIds)];
  if (!isValidObjectId(batchId) || !userIds.every((id) => isValidObjectId(id))) return { error: "Invalid request" };

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: "Batch not found" };
  if (batch.status === "closed") return { error: "This batch is closed" };
  if ((await User.countDocuments({ _id: { $in: userIds }, role: "member" })) !== userIds.length) {
    return { error: "Member not found" };
  }

  if (batch.type === "individual") {
    if (units !== 1) return { error: "An individual batch has exactly 1 unit" };
    if (userIds.length > 1 || (await BatchMember.exists({ batch: batchId }))) {
      return { error: "An individual batch has only one member" };
    }
  }
  if (await BatchMember.exists({ batch: batchId, user: { $in: userIds } })) {
    return { error: "Some of these members are already in the batch" };
  }

  await BatchMember.insertMany(userIds.map((user) => ({ batch: batchId, user, units })));
  revalidatePath("/batches/[id]", "layout");
  revalidatePath("/batches");
  return { ok: true };
}

/** Fund batch: a member can be removed only while they have no deposit or withdrawal, so no money history is lost. */
export async function removeBatchMember(batchId: string, userId: string): Promise<Result> {
  await requireAdmin();
  if (!isValidObjectId(batchId) || !isValidObjectId(userId)) return { error: "Invalid request" };

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch || batch.status === "closed") return { error: "Batch not found or closed" };
  if (batch.type !== "fund") return { error: "Members can only be removed from a fund batch" };

  const filter = { batch: batchId, user: userId };
  if ((await Contribution.exists(filter)) || (await Withdrawal.exists(filter))) {
    return { error: "This member has payments in this batch, so they cannot be removed" };
  }

  const result = await BatchMember.deleteOne(filter);
  if (result.deletedCount === 0) return { error: "That person is not in this batch" };
  revalidatePath("/batches/[id]", "layout");
  revalidatePath("/batches");
  return { ok: true };
}

/** What a member currently holds in a batch (deposits minus withdrawals), in cents. */
async function heldCents(batchId: string, userId: string) {
  const filter = { batch: batchId, user: userId };
  const [deposits, payouts] = await Promise.all([
    Contribution.find(filter).select("amount").lean(),
    Withdrawal.find(filter).select("amount").lean(),
  ]);
  const total = (rows: { amount: number }[]) => rows.reduce((sum, row) => sum + toCents(row.amount), 0);
  return total(deposits) - total(payouts);
}

export async function updateMemberUnits(batchId: string, userId: string, units: number): Promise<Result> {
  await requireAdmin();
  if (!isValidObjectId(batchId) || !isValidObjectId(userId) || !Number.isInteger(units) || units < 0 || units > 1000) {
    return { error: "Invalid request" };
  }
  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch || batch.status === "closed") return { error: "Batch not found or closed" };
  if (batch.type === "individual") return { error: "An individual batch has exactly 1 unit" };

  // Fewer units must still cover what the member holds in the batch.
  const held = await heldCents(batchId, userId);
  if (batch.unitAmount && units * toCents(batch.unitAmount) < held) {
    return { error: `This member holds ${formatMoney(held / 100)} in this batch, which needs more units` };
  }

  const result = await BatchMember.updateOne({ batch: batchId, user: userId }, { units });
  if (result.matchedCount === 0) return { error: "That person is not in this batch" };
  revalidatePath("/batches/[id]", "layout");
  return { ok: true };
}

type Entry = { batch: string; user: string; amount: number; date: Date; note: string; recordedBy: string };

/** Checks shared by deposits and withdrawals: admin, valid input, open batch, person is in the batch. */
type BatchRef = { _id: Types.ObjectId; type: string; unitAmount?: number | null };

async function prepareEntry(batchId: string, input: ContributionInput): Promise<{ error: string } | { batch: BatchRef; entry: Entry }> {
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

  const entry: Entry = {
    batch: batchId,
    user: userId,
    amount: Math.round(amount * 100) / 100,
    date: toDate(date),
    note: note ?? "",
    recordedBy: admin.id,
  };
  return { batch, entry };
}

function refresh() {
  revalidatePath("/batches/[id]", "layout");
  revalidatePath("/batches");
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
  const units = membership?.units ?? 0;
  if (units === 0) return "This member has no units. Add a unit first.";

  const dueCents = units * unitCents - (await heldCents(String(batch._id), userId));
  if (dueCents <= 0) return `This member has already paid for all ${units} unit(s). Add another unit first.`;
  if (toCents(amount) > dueCents) return `Only ${formatMoney(dueCents / 100)} is still due from this member`;
  return null;
}

export async function recordContribution(batchId: string, input: ContributionInput): Promise<Result> {
  const prepared = await prepareEntry(batchId, input);
  if ("error" in prepared) return { error: prepared.error };
  const { batch, entry } = prepared;

  const problem = await checkFundDeposit(batch, entry.user, entry.amount);
  if (problem) return { error: problem };

  await Contribution.create(entry);
  refresh();
  return { ok: true };
}

/**
 * Individual batch: any amount. Fund batch: whole units only, and the same number of units
 * is taken away from the member. Profit is paid out when the batch is closed, not here.
 */
export async function recordWithdrawal(batchId: string, input: WithdrawalInput): Promise<Result> {
  const prepared = await prepareEntry(batchId, input);
  if ("error" in prepared) return { error: prepared.error };
  const { batch, entry } = prepared;

  // The batch can only pay out money it holds.
  const cash = await cashBalance(batchId);
  if (entry.amount > cash) return { error: `Only ${formatMoney(cash)} is available in this batch` };

  let unitsTaken = 0;
  if (batch.type === "fund" && batch.unitAmount) {
    const unitCents = toCents(batch.unitAmount);
    const cents = toCents(entry.amount);
    if (cents % unitCents !== 0) return { error: `A withdrawal must be a multiple of ${formatMoney(batch.unitAmount)} (one unit)` };

    const held = await heldCents(batchId, entry.user);
    if (cents > held) return { error: `This member holds only ${formatMoney(held / 100)} in this batch` };

    unitsTaken = cents / unitCents;
    const taken = await BatchMember.updateOne(
      { batch: batchId, user: entry.user, units: { $gte: unitsTaken } },
      { $inc: { units: -unitsTaken } },
    );
    if (taken.modifiedCount === 0) return { error: `This member has fewer than ${unitsTaken} unit(s)` };
  }

  try {
    await Withdrawal.create({ ...entry, units: unitsTaken });
  } catch (error) {
    // Give the units back so money and units stay in step.
    if (unitsTaken) await BatchMember.updateOne({ batch: batchId, user: entry.user }, { $inc: { units: unitsTaken } });
    throw error;
  }
  refresh();
  return { ok: true };
}

type StoredTrade = { _id: Types.ObjectId; type: "buy" | "sell"; stock: string; quantity: number; price: number; chargeType: "percent" | "fixed"; chargeValue: number; lot?: Types.ObjectId | null; date: Date };
const asLike = (t: StoredTrade): TradeLike => ({
  id: String(t._id),
  type: t.type,
  stock: t.stock,
  quantity: t.quantity,
  price: t.price,
  chargeType: t.chargeType ?? "percent",
  chargeValue: t.chargeValue ?? 0,
  lot: t.lot ? String(t.lot) : null,
  date: t.date.toISOString().slice(0, 10),
});

/** Buy: the batch must have the cash. Sell: names the buy it sells from, which must still hold that many shares. */
export async function recordTrade(batchId: string, input: TradeInput): Promise<Result> {
  const admin = await requireAdmin();
  const parsed = tradeSchema.safeParse(input);
  if (!isValidObjectId(batchId) || !parsed.success) {
    return { error: parsed.success ? "Invalid request" : parsed.error.issues[0].message };
  }
  const { type, quantity, price, chargeType, chargeValue, date, note, lotId } = parsed.data;
  let stock = parsed.data.stock;

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch) return { error: "Batch not found" };
  if (batch.status === "closed") return { error: "This batch is closed" };

  let lot: Types.ObjectId | null = null;
  if (type === "sell") {
    if (!lotId || !isValidObjectId(lotId)) return { error: "Choose what to sell" };
    const buy = await Trade.findOne({ _id: lotId, batch: batchId, type: "buy" }).lean();
    if (!buy) return { error: "That purchase was not found" };
    lot = buy._id;
    stock = buy.stock;
  }

  const trade = { _id: new Types.ObjectId(), type, stock, quantity, price: round(price), chargeType, chargeValue: commission(chargeType, chargeValue), lot, date: toDate(date) };

  const existing = await Trade.find({ batch: batchId }).lean();
  const { error } = buildLots([...existing, trade].map(asLike));
  if (error) return { error };

  if (type === "buy") {
    const cash = await cashBalance(batchId);
    if (-cashEffect(trade) > cash) return { error: `This buy needs ${formatMoney(-cashEffect(trade))} but the batch has only ${formatMoney(cash)}` };
  }

  await Trade.create({ ...trade, batch: batchId, note: note ?? "", recordedBy: admin.id });
  refresh();
  return { ok: true };
}

/**
 * Correct a purchase (name, quantity, price, commission, date, note). Sells keep pointing at it,
 * so the new numbers must still allow every sell and leave the batch with cash.
 */
export async function updateTrade(batchId: string, tradeId: string, input: TradeInput): Promise<Result> {
  await requireAdmin();
  const parsed = tradeSchema.safeParse({ ...input, type: "buy" });
  if (!isValidObjectId(batchId) || !isValidObjectId(tradeId) || !parsed.success) {
    return { error: parsed.success ? "Invalid request" : parsed.error.issues[0].message };
  }
  const { stock, quantity, price, chargeType, chargeValue, date, note } = parsed.data;

  await connectDB();
  const batch = await Batch.findById(batchId).lean();
  if (!batch || batch.status === "closed") return { error: "Batch not found or closed" };

  const all = await Trade.find({ batch: batchId }).lean();
  const target = all.find((t) => String(t._id) === tradeId && t.type === "buy");
  if (!target) return { error: "That purchase was not found" };

  const next = { ...target, stock, quantity, price: round(price), chargeType, chargeValue: commission(chargeType, chargeValue), date: toDate(date) };
  const sells = all.filter((t) => t.type === "sell" && String(t.lot) === tradeId);
  const renamed = all.map((t) => (t === target ? next : sells.includes(t) ? { ...t, stock } : t));

  const { error } = buildLots(renamed.map(asLike));
  if (error) return { error };

  const cash = await cashBalance(batchId);
  if (cash - cashEffect(target) + cashEffect(next) < 0) {
    return { error: `The batch does not have enough cash for this change (cash now ${formatMoney(cash)})` };
  }

  await Trade.updateOne({ _id: tradeId }, { stock, quantity, price: next.price, chargeType: next.chargeType, chargeValue: next.chargeValue, date: next.date, note: note ?? "" });
  if (sells.length) await Trade.updateMany({ batch: batchId, lot: tradeId }, { stock });
  refresh();
  return { ok: true };
}
