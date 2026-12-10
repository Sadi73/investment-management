import { route, readJson, loadBatchFor, assertActive, pageParams, ApiError, oid } from "@/lib/api";
import { calcSale } from "@/lib/calc";
import { Purchase, Sale } from "@/lib/models";
import { saleCreateSchema } from "@/lib/schemas";

export const GET = route<{ id: string }>({}, async (req, user, { id }) => {
  await loadBatchFor(user, id);
  const { page, pageSize, dir } = pageParams(req);
  const [total, rows] = await Promise.all([
    Sale.countDocuments({ batchId: id }),
    Sale.find({ batchId: id })
      .sort({ sellingDate: dir, _id: dir })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
  ]);
  const ps = await Purchase.find({ _id: { $in: rows.map((r) => r.purchaseId) } }).lean();
  const pmap = new Map(ps.map((p) => [String(p._id), p]));
  return {
    total,
    page,
    pageSize,
    items: rows.map((s) => {
      const p = pmap.get(String(s.purchaseId));
      return {
        id: String(s._id),
        purchaseId: String(s.purchaseId),
        itemName: p?.itemName ?? "?",
        purchaseDate: p?.purchaseDate,
        sellingDate: s.sellingDate,
        unitPrice: s.unitPrice,
        quantity: s.quantity,
        sellingAmount: s.sellingAmount,
        commissionRate: s.commissionRate,
        commissionAmount: s.commissionAmount,
        netRevenue: s.netRevenue,
        totalCost: p?.totalCost ?? 0,
        realizedProfit: s.netRevenue - (p?.totalCost ?? 0),
      };
    }),
  };
});

export const POST = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  const batch = await loadBatchFor(user, id);
  assertActive(batch);
  const b = saleCreateSchema.parse(await readJson(req));
  oid(b.purchaseId, "Purchase");
  const purchase = await Purchase.findOne({ _id: b.purchaseId, batchId: id });
  if (!purchase) throw new ApiError(404, "Purchase not found in this batch");
  if (b.sellingDate < purchase.purchaseDate) {
    throw new ApiError(400, "Sale date cannot be before the purchase date");
  }
  if (await Sale.exists({ purchaseId: purchase._id })) {
    throw new ApiError(409, "This purchase has already been sold");
  }
  try {
    // Quantity always comes from the purchase: full-quantity selling only.
    const s = await Sale.create({
      purchaseId: purchase._id,
      batchId: id,
      sellingDate: b.sellingDate,
      ...calcSale(b.unitPrice, purchase.quantity),
      createdBy: user.id,
    });
    return { id: String(s._id) };
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new ApiError(409, "This purchase has already been sold");
    throw e;
  }
});
