import { halfAwayFromZero } from "./money";
import { BatchMember, Purchase, Sale } from "./models";

type M = { userId: string; unitCount: number };
type P = { id: string; totalCost: number; purchaseAmount: number; commissionAmount: number };
type S = { purchaseId: string; sellingAmount: number; commissionAmount: number; netRevenue: number };

/** Split `pool` (signed integer paisa) by units using the largest-remainder method so shares sum exactly. */
export function allocateByUnits(pool: number, members: M[]) {
  const total = members.reduce((a, m) => a + m.unitCount, 0);
  if (total === 0) return members.map((m) => ({ userId: m.userId, share: 0 }));
  const sign = pool < 0 ? -1 : 1;
  const abs = Math.abs(pool);
  const rows = members.map((m, i) => {
    const exact = abs * m.unitCount;
    return { i, userId: m.userId, base: Math.floor(exact / total), rem: exact % total };
  });
  let left = abs - rows.reduce((a, r) => a + r.base, 0);
  [...rows].sort((a, b) => b.rem - a.rem || a.i - b.i).forEach((r) => {
    if (left > 0) {
      r.base += 1;
      left -= 1;
    }
  });
  return rows.map((r) => ({ userId: r.userId, share: sign * r.base }));
}

export function computeSummary(members: M[], purchases: P[], sales: S[]) {
  const salesByPurchase = new Map(sales.map((s) => [s.purchaseId, s]));
  const totalUnits = members.reduce((a, m) => a + m.unitCount, 0);

  const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
  const soldPurchases = purchases.filter((p) => salesByPurchase.has(p.id));
  const unsoldPurchases = purchases.filter((p) => !salesByPurchase.has(p.id));

  const realizedNet = sum(soldPurchases, (p) => salesByPurchase.get(p.id)!.netRevenue - p.totalCost);
  const investorPool = halfAwayFromZero(realizedNet);
  const businessShare = realizedNet - investorPool;
  const allocations = allocateByUnits(investorPool, members);

  return {
    totalUnits,
    totalContribution: undefined as number | undefined, // filled by caller (units × unit value)
    purchaseAmount: sum(purchases, (p) => p.purchaseAmount),
    purchaseCommission: sum(purchases, (p) => p.commissionAmount),
    totalPurchaseCost: sum(purchases, (p) => p.totalCost),
    sellingAmount: sum(sales, (s) => s.sellingAmount),
    sellingCommission: sum(sales, (s) => s.commissionAmount),
    netSaleRevenue: sum(sales, (s) => s.netRevenue),
    totalCommission: sum(purchases, (p) => p.commissionAmount) + sum(sales, (s) => s.commissionAmount),
    purchaseCount: purchases.length,
    saleCount: sales.length,
    unsoldCount: unsoldPurchases.length,
    unsoldInventoryCost: sum(unsoldPurchases, (p) => p.totalCost),
    realizedNet, // realized net profit/loss (sold purchases only)
    investorPool,
    businessShare,
    allocations,
  };
}

export async function batchSummary(batchId: string) {
  const [members, purchases, sales] = await Promise.all([
    BatchMember.find({ batchId }).lean(),
    Purchase.find({ batchId }).lean(),
    Sale.find({ batchId }).lean(),
  ]);
  const s = computeSummary(
    members.map((m) => ({ userId: String(m.userId), unitCount: m.unitCount })),
    purchases.map((p) => ({ ...p, id: String(p._id) })),
    sales.map((x) => ({ ...x, purchaseId: String(x.purchaseId) })),
  );
  s.totalContribution = members.reduce((a, m) => a + m.contributionAmount, 0);
  return s;
}
