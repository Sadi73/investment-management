import "server-only";
import { isValidObjectId, Types, type QueryFilter } from "mongoose";
import { cache } from "react";
import { connectDB } from "./db";
import { Batch } from "./models/batch";
import { BatchMember } from "./models/batch-member";
import { Contribution } from "./models/contribution";
import { Trade } from "./models/trade";
import { User } from "./models/user";
import { buildLots, cashEffect, round } from "./trades";
import { Withdrawal } from "./models/withdrawal";

const date = (value: Date) => value.toISOString().slice(0, 10);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const money = round;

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
  const batches = await summarize({ _id: { $in: memberships.map((m) => m.batch) } });

  const filter = { batch: { $in: batches.map((b) => b.id) } };
  const [contributions, withdrawals, trades] = await Promise.all([
    Contribution.find({ ...filter, user: userId }).select("batch amount").lean(),
    Withdrawal.find({ ...filter, user: userId }).select("batch amount").lean(),
    Trade.find(filter).sort({ date: 1, createdAt: 1 }).lean(),
  ]);
  const of = <T extends { batch: Types.ObjectId }>(rows: T[], id: string) => rows.filter((r) => String(r.batch) === id);

  return batches.map((b) => {
    const contributed = money(sum(of(contributions, b.id).map((c) => c.amount)));
    const withdrawn = money(sum(of(withdrawals, b.id).map((w) => w.amount)));
    const profit = profitShare(b.type, tradeSummary(of(trades, b.id)).realized);
    return { ...b, mine: { contributed, balance: money(contributed + (profit ?? 0) - withdrawn) } };
  });
}

/**
 * The member's part of the realized profit. In an individual batch all of it is theirs.
 * For a fund the split is not decided yet, so nothing is added (null).
 */
function profitShare(batchType: string, realized: number) {
  return batchType === "individual" ? realized : null;
}

type BatchDoc = {
  _id: Types.ObjectId;
  name: string;
  type: string;
  status: string;
  unitAmount?: number | null;
  startDate: Date;
};

type TradeRow = { type: "buy" | "sell"; stock: string; quantity: number; price: number; chargeType: "percent" | "fixed"; chargeValue: number };

type Entry = { _id: Types.ObjectId; amount: number; date: Date; note?: string | null };

const toBatchInfo = (
  batch: BatchDoc,
  memberships: { units: number }[],
  contributions: { amount: number }[],
  withdrawals: { amount: number }[],
  trades: TradeRow[],
) => {
  const totalCollected = sum(contributions.map((c) => c.amount));
  const totalWithdrawn = sum(withdrawals.map((w) => w.amount));
  return {
    id: String(batch._id),
    name: batch.name,
    type: batch.type,
    status: batch.status,
    unitAmount: batch.unitAmount ?? null,
    startDate: date(batch.startDate),
    totalUnits: sum(memberships.map((m) => m.units)),
    totalCollected,
    totalWithdrawn,
    cash: money(totalCollected - totalWithdrawn + sum(trades.map(cashEffect))),
  };
};

/** One deposit or withdrawal row. */
const toEntry = (e: Entry) => ({ id: String(e._id), amount: e.amount, date: date(e.date), note: e.note ?? "" });

async function findBatch(batchId: string) {
  if (!isValidObjectId(batchId)) return null;
  await connectDB();
  return Batch.findById(batchId).lean();
}

const newestFirst = { date: -1, createdAt: -1 } as const;

/** populate() gives null when the user record no longer exists. */
type Person = { user: { _id: Types.ObjectId; name: string } | null };

const withPerson = <T extends Entry & Person>(e: T) => ({
  ...toEntry(e),
  userId: String(e.user?._id),
  name: e.user?.name ?? "Unknown",
});

type StoredTrade = TradeRow & { _id: Types.ObjectId; lot?: Types.ObjectId | null; date: Date; note?: string | null };

const toTradeLike = (t: StoredTrade) => ({
  id: String(t._id),
  type: t.type,
  stock: t.stock,
  quantity: t.quantity,
  price: t.price,
  chargeType: t.chargeType ?? "percent",
  chargeValue: t.chargeValue ?? 0,
  lot: t.lot ? String(t.lot) : null,
  note: t.note ?? "",
  date: date(t.date),
});

/** Lots built from a batch's trades, with the totals the pages show. */
function tradeSummary(trades: StoredTrade[]) {
  const { lots } = buildLots(trades.map(toTradeLike));
  return {
    invested: money(sum(lots.map((l) => l.invested))),
    realized: money(sum(lots.map((l) => l.realized))),
    lots: lots.sort((a, b) => b.date.localeCompare(a.date)), // newest first
  };
}

/** Admin: the whole batch with every member, deposit and withdrawal. */
export const getBatch = cache(async (batchId: string) => {
  const batch = await findBatch(batchId);
  if (!batch) return null;

  const [memberships, contributions, withdrawals, trades] = await Promise.all([
    BatchMember.find({ batch: batchId }).populate<Person>("user", "name").lean(),
    Contribution.find({ batch: batchId }).sort(newestFirst).populate<Person>("user", "name").lean(),
    Withdrawal.find({ batch: batchId }).sort(newestFirst).populate<Person>("user", "name").lean(),
    Trade.find({ batch: batchId }).sort({ date: 1, createdAt: 1 }).lean(),
  ]);

  const deposits = contributions.map(withPerson);
  const payouts = withdrawals.map(withPerson);
  const totalOf = (rows: { userId: string; amount: number }[], userId: string) =>
    sum(rows.filter((r) => r.userId === userId).map((r) => r.amount));

  const members = memberships
    .map((m) => {
      const userId = String(m.user?._id);
      const contributed = totalOf(deposits, userId);
      const withdrawn = totalOf(payouts, userId);
      const held = money(contributed - withdrawn); // what the member currently has in the batch
      // Fund: each unit has a price, so we know what the member owes. Individual: any amount, nothing is "due".
      const toPay = batch.unitAmount ? money(m.units * batch.unitAmount) : null;
      const due = toPay === null ? null : Math.max(0, money(toPay - held));
      const payment: "paid" | "partial" | "unpaid" | null =
        toPay === null || m.units === 0 ? null : due === 0 ? "paid" : held > 0 ? "partial" : "unpaid";
      return { userId, name: m.user?.name ?? "Unknown", units: m.units, contributed, withdrawn, held, toPay, due, payment };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const isFund = batch.unitAmount != null;
  return {
    ...toBatchInfo(batch, memberships, contributions, withdrawals, trades),
    ...tradeSummary(trades),
    totalToPay: isFund ? sum(members.map((m) => m.toPay ?? 0)) : null,
    totalDue: isFund ? sum(members.map((m) => m.due ?? 0)) : null,
    members,
    deposits,
    withdrawals: payouts,
  };
});

/** Member: batch totals plus their own units, deposits and withdrawals. Null when they are not in the batch. */
export const getMemberBatch = cache(async (batchId: string, userId: string) => {
  const batch = await findBatch(batchId);
  if (!batch) return null;

  const [memberships, contributions, withdrawals, trades] = await Promise.all([
    BatchMember.find({ batch: batchId }).lean(),
    Contribution.find({ batch: batchId }).sort(newestFirst).lean(),
    Withdrawal.find({ batch: batchId }).sort(newestFirst).lean(),
    Trade.find({ batch: batchId }).lean(),
  ]);
  const membership = memberships.find((m) => String(m.user) === userId);
  if (!membership) return null;

  const mine = <T extends { user: Types.ObjectId }>(rows: T[]) => rows.filter((r) => String(r.user) === userId);
  const deposits = mine(contributions).map(toEntry);
  const payouts = mine(withdrawals).map(toEntry);
  const contributed = sum(deposits.map((d) => d.amount));
  const withdrawn = sum(payouts.map((w) => w.amount));

  const principal = money(contributed - withdrawn);
  const toPay = batch.unitAmount ? money(membership.units * batch.unitAmount) : null;
  const due = toPay === null ? null : Math.max(0, money(toPay - principal));
  const payment: "paid" | "partial" | "unpaid" | null =
    toPay === null || membership.units === 0 ? null : due === 0 ? "paid" : principal > 0 ? "partial" : "unpaid";
  const summary = tradeSummary(trades);
  const profit = profitShare(batch.type, summary.realized);

  return {
    ...toBatchInfo(batch, memberships, contributions, withdrawals, trades),
    ...summary,
    units: membership.units,
    contributed,
    withdrawn,
    profit,
    balance: money(principal + (profit ?? 0)),
    toPay,
    due,
    payment,
    deposits,
    withdrawals: payouts,
  };
});

/** Money in the batch's hands: deposits minus withdrawals, minus what buys spent, plus what sells brought in. */
export async function cashBalance(batchId: string) {
  const match = { $match: { batch: new Types.ObjectId(batchId) } };
  const group = { $group: { _id: null, total: { $sum: "$amount" } } };
  const [deposited, withdrawn, trades] = await Promise.all([
    Contribution.aggregate<{ total: number }>([match, group]),
    Withdrawal.aggregate<{ total: number }>([match, group]),
    Trade.find({ batch: batchId }).lean(),
  ]);
  return money((deposited[0]?.total ?? 0) - (withdrawn[0]?.total ?? 0) + sum(trades.map(cashEffect)));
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
