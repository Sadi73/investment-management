import assert from "node:assert/strict";
import { commissionOf, toPaisa, formatBDT } from "../src/lib/money";
import { calcPurchase, calcSale } from "../src/lib/calc";
import { computeSummary, allocateByUnits } from "../src/lib/finance";
import { batchEnd } from "../src/lib/dates";

// SRS 3.5 example
const p = calcPurchase(toPaisa("1000")!, 100);
assert.equal(p.purchaseAmount, 10_000_000);
assert.equal(p.commissionAmount, 45_000);
assert.equal(p.totalCost, 10_045_000);
const s = calcSale(toPaisa("1200")!, 100);
assert.equal(s.commissionAmount, 54_000);
assert.equal(s.netRevenue, 11_946_000);
assert.equal(s.netRevenue - p.totalCost, 1_901_000); // BDT 19,010

// SRS 3.1 members A=10, B=6, C=4 and 3.3 split
const members = [
  { userId: "A", unitCount: 10 },
  { userId: "B", unitCount: 6 },
  { userId: "C", unitCount: 4 },
];
const sum = computeSummary(members, [{ id: "p1", ...p }], [{ purchaseId: "p1", ...s }]);
assert.equal(sum.realizedNet, 1_901_000);
assert.equal(sum.investorPool + sum.businessShare, sum.realizedNet);
assert.equal(sum.allocations.reduce((a, x) => a + x.share, 0), sum.investorPool);
assert.equal(sum.unsoldCount, 0);

// unsold stock excluded from P/L
const sum2 = computeSummary(members, [{ id: "p1", ...p }, { id: "p2", ...p }], [{ purchaseId: "p1", ...s }]);
assert.equal(sum2.realizedNet, 1_901_000);
assert.equal(sum2.unsoldInventoryCost, p.totalCost);

// SRS 3.3: profit 20,000 => investors 10,000; 20 of 100 units => 2,000
const a = allocateByUnits(1_000_000, [{ userId: "x", unitCount: 20 }, { userId: "y", unitCount: 80 }]);
assert.equal(a[0].share, 200_000);

// losses and odd paisa still sum exactly
const l = allocateByUnits(-1001, [1, 1, 1].map((u, i) => ({ userId: String(i), unitCount: u })));
assert.equal(l.reduce((x, y) => x + y.share, 0), -1001);

assert.equal(toPaisa("12.345"), null);
assert.equal(toPaisa("12.3"), 1230);
assert.equal(commissionOf(1), 0);
assert.equal(commissionOf(111), 0); assert.equal(commissionOf(112), 1);
assert.equal(formatBDT(-123456), "-BDT 1,234.56");
assert.equal(batchEnd(new Date("2026-12-01T00:00:00Z")).toISOString().slice(0, 10), "2027-02-28");
assert.equal(batchEnd(new Date("2026-11-30T00:00:00Z")).toISOString().slice(0, 10), "2027-02-27");
console.log("finance tests passed");
