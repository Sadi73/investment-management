import { route, readJson, loadBatchFor, assertActive, pageParams } from "@/lib/api";
import { calcPurchase } from "@/lib/calc";
import { Purchase, Sale } from "@/lib/models";
import { purchaseSchema } from "@/lib/schemas";

export const GET = route<{ id: string }>({}, async (req, user, { id }) => {
  await loadBatchFor(user, id);
  const { page, pageSize, dir } = pageParams(req);
  const sold = new URL(req.url).searchParams.get("sold"); // "0" => inventory only
  const soldIds = await Sale.find({ batchId: id }).distinct("purchaseId");
  const filter: Record<string, unknown> = { batchId: id };
  if (sold === "0") filter._id = { $nin: soldIds };
  if (sold === "1") filter._id = { $in: soldIds };

  const [total, rows] = await Promise.all([
    Purchase.countDocuments(filter),
    Purchase.find(filter)
      .sort({ purchaseDate: dir, _id: dir })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);
  const sales = await Sale.find({ purchaseId: { $in: rows.map((r) => r._id) } }).lean();
  const smap = new Map(sales.map((s) => [String(s.purchaseId), s]));
  return {
    total,
    page,
    pageSize,
    items: rows.map((p) => {
      const s = smap.get(String(p._id));
      return {
        id: String(p._id),
        purchaseDate: p.purchaseDate,
        itemName: p.itemName,
        unitPrice: p.unitPrice,
        quantity: p.quantity,
        purchaseAmount: p.purchaseAmount,
        commissionRate: p.commissionRate,
        commissionAmount: p.commissionAmount,
        totalCost: p.totalCost,
        sold: !!s,
        saleId: s ? String(s._id) : null,
      };
    }),
  };
});

export const POST = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  const batch = await loadBatchFor(user, id);
  assertActive(batch);
  const b = purchaseSchema.parse(await readJson(req));
  const p = await Purchase.create({
    batchId: id,
    itemName: b.itemName,
    purchaseDate: b.purchaseDate,
    ...calcPurchase(b.unitPrice, b.quantity),
    createdBy: user.id,
  });
  return { id: String(p._id) };
});
