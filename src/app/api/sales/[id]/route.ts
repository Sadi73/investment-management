import { route, readJson, loadBatchFor, assertActive, ApiError, oid } from "@/lib/api";
import { calcSale } from "@/lib/calc";
import { Purchase, Sale } from "@/lib/models";
import { salePatchSchema } from "@/lib/schemas";

// Correct a sale's date/price. Quantity is always the purchase quantity.
export const PATCH = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  oid(id, "Sale");
  const s = await Sale.findById(id);
  if (!s) throw new ApiError(404, "Sale not found");
  const batch = await loadBatchFor(user, String(s.batchId));
  assertActive(batch);
  const b = salePatchSchema.parse(await readJson(req));
  const p = await Purchase.findById(s.purchaseId);
  if (!p) throw new ApiError(409, "Source purchase missing");
  if (b.sellingDate < p.purchaseDate) throw new ApiError(400, "Sale date cannot be before the purchase date");
  s.sellingDate = b.sellingDate;
  Object.assign(s, calcSale(b.unitPrice, p.quantity));
  await s.save();
  return { ok: true };
});
