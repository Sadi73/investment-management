import { route, readJson, loadBatchFor, assertActive, ApiError, oid } from "@/lib/api";
import { calcPurchase } from "@/lib/calc";
import { Purchase, Sale } from "@/lib/models";
import { purchaseSchema } from "@/lib/schemas";

// Correct a purchase (no deletion). Integrity checks protect any linked sale.
export const PATCH = route<{ id: string }>({ role: "admin" }, async (req, user, { id }) => {
  oid(id, "Purchase");
  const p = await Purchase.findById(id);
  if (!p) throw new ApiError(404, "Purchase not found");
  const batch = await loadBatchFor(user, String(p.batchId));
  assertActive(batch);
  const b = purchaseSchema.parse(await readJson(req));
  const sale = await Sale.findOne({ purchaseId: id });
  if (sale) {
    if (b.quantity !== sale.quantity) {
      throw new ApiError(409, "Quantity cannot change: this purchase is already sold in full");
    }
    if (b.purchaseDate > sale.sellingDate) {
      throw new ApiError(409, "Purchase date cannot be after its sale date");
    }
  }
  p.itemName = b.itemName;
  p.purchaseDate = b.purchaseDate;
  Object.assign(p, calcPurchase(b.unitPrice, b.quantity));
  await p.save();
  return { ok: true };
});
