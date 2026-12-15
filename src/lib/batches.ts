import "server-only";
import { isValidObjectId, Types, type QueryFilter } from "mongoose";
import { connectDB } from "./db";
import { Batch } from "./models/batch";
import { BatchMember } from "./models/batch-member";
import { Contribution } from "./models/contribution";
import { User } from "./models/user";

const date = (value: Date) => value.toISOString().slice(0, 10);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
/** Rounds to 2 decimals so sums of taka amounts do not drift. */
const money = (value: number) => Math.round(value * 100) / 100;

async function summarize(filter: QueryFilter<unknown>) {
  const batches = await Batch.find(filter).sort({ createdAt: -1 }).lean();
  const ids = batches.map((b) => b._id);

  const [totals, counts] = await Promise.all([
    Contribution.aggregate<{ _id: Types.ObjectId; total: number }>([
      { $match: { batch: { $in: ids } } },
      { $group: { _id: "$batch", total: { $sum: "$amount" } } },
    ]),
    BatchMember.aggregate<{ _id: Types.ObjectId; members: number }>([
      { $match: { batch: { $in: ids } } },
      { $group: { _id: "$batch", members: { $sum: 1 } } },
    ]),
  ]);
  const totalOf = new Map(totals.map((t) => [String(t._id), t.total]));
  const membersOf = new Map(counts.map((c) => [String(c._id), c.members]));

  return batches.map((b) => ({
    id: String(b._id),
    name: b.name,
    type: b.type,
    status: b.status,
    startDate: date(b.startDate),
    members: membersOf.get(String(b._id)) ?? 0,
    collected: totalOf.get(String(b._id)) ?? 0,
  }));
}

export type BatchSummary = Awaited<ReturnType<typeof summarize>>[number];

/** Admin: every batch. */
export async function listAllBatches() {
  await connectDB();
  return summarize({});
}

/** Member: only the batches they belong to. */
export async function listMemberBatches(userId: string) {
  await connectDB();
  const memberships = await BatchMember.find({ user: userId }).select("batch").lean();
  return summarize({ _id: { $in: memberships.map((m) => m.batch) } });
}

type BatchDoc = {
  _id: Types.ObjectId;
  name: string;
  type: string;
  status: string;
  unitAmount?: number | null;
  startDate: Date;
};

const toBatchInfo = (batch: BatchDoc, memberships: { units: number }[], contributions: { amount: number }[]) => ({
  id: String(batch._id),
  name: batch.name,
  type: batch.type,
  status: batch.status,
  unitAmount: batch.unitAmount ?? null,
  startDate: date(batch.startDate),
  totalUnits: sum(memberships.map((m) => m.units)),
  totalCollected: sum(contributions.map((c) => c.amount)),
});

const toDeposit = (c: { _id: Types.ObjectId; amount: number; date: Date; note?: string | null }) => ({
  id: String(c._id),
  amount: c.amount,
  date: date(c.date),
  note: c.note ?? "",
});

async function findBatch(batchId: string) {
  if (!isValidObjectId(batchId)) return null;
  await connectDB();
  return Batch.findById(batchId).lean();
}

const findContributions = (batchId: string) => Contribution.find({ batch: batchId }).sort({ date: -1, createdAt: -1 });

/** populate() gives null when the user record no longer exists. */
type Person = { user: { _id: Types.ObjectId; name: string } | null };

/** Admin: the whole batch with every member and deposit. */
export async function getBatch(batchId: string) {
  const batch = await findBatch(batchId);
  if (!batch) return null;

  const [memberships, contributions] = await Promise.all([
    BatchMember.find({ batch: batchId }).populate<Person>("user", "name").lean(),
    findContributions(batchId).populate<Person>("user", "name").lean(),
  ]);

  const deposits = contributions.map((c) => ({
    ...toDeposit(c),
    userId: String(c.user?._id),
    name: c.user?.name ?? "Unknown",
  }));
  const members = memberships
    .map((m) => {
      const userId = String(m.user?._id);
      const contributed = sum(deposits.filter((d) => d.userId === userId).map((d) => d.amount));
      // Fund: each unit has a price, so we know what the member owes. Individual: any amount, nothing is "due".
      const toPay = batch.unitAmount ? money(m.units * batch.unitAmount) : null;
      const due = toPay === null ? null : Math.max(0, money(toPay - contributed));
      const payment: "paid" | "partial" | "unpaid" | null =
        toPay === null ? null : due === 0 ? "paid" : contributed > 0 ? "partial" : "unpaid";
      return { userId, name: m.user?.name ?? "Unknown", units: m.units, contributed, toPay, due, payment };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const isFund = batch.unitAmount != null;
  return {
    ...toBatchInfo(batch, memberships, contributions),
    totalToPay: isFund ? sum(members.map((m) => m.toPay ?? 0)) : null,
    totalDue: isFund ? sum(members.map((m) => m.due ?? 0)) : null,
    members,
    deposits,
  };
}

/** Member: batch totals plus their own units and deposits. Null when they are not in the batch. */
export async function getMemberBatch(batchId: string, userId: string) {
  const batch = await findBatch(batchId);
  if (!batch) return null;

  const [memberships, contributions] = await Promise.all([
    BatchMember.find({ batch: batchId }).lean(),
    findContributions(batchId).lean(),
  ]);
  const membership = memberships.find((m) => String(m.user) === userId);
  if (!membership) return null;

  const deposits = contributions.filter((c) => String(c.user) === userId).map(toDeposit);
  return {
    ...toBatchInfo(batch, memberships, contributions),
    units: membership.units,
    contributed: sum(deposits.map((d) => d.amount)),
    deposits,
  };
}

/** Active members who can still be added to the batch. */
export async function listAddableMembers(batchId: string) {
  await connectDB();
  const taken = await BatchMember.find({ batch: batchId }).select("user").lean();
  const users = await User.find({ role: "member", status: "active", _id: { $nin: taken.map((t) => t.user) } })
    .select("name email")
    .sort({ name: 1 })
    .lean();
  return users.map((u) => ({ id: String(u._id), label: `${u.name} (${u.email})` }));
}
