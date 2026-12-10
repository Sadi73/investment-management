import { COMMISSION_RATE, commissionOf } from "./money";

export function calcPurchase(unitPrice: number, quantity: number) {
  const purchaseAmount = unitPrice * quantity;
  const commissionAmount = commissionOf(purchaseAmount);
  return {
    unitPrice,
    quantity,
    purchaseAmount,
    commissionRate: COMMISSION_RATE,
    commissionAmount,
    totalCost: purchaseAmount + commissionAmount,
  };
}

export function calcSale(unitPrice: number, quantity: number) {
  const sellingAmount = unitPrice * quantity;
  const commissionAmount = commissionOf(sellingAmount);
  return {
    unitPrice,
    quantity,
    sellingAmount,
    commissionRate: COMMISSION_RATE,
    commissionAmount,
    netRevenue: sellingAmount - commissionAmount,
  };
}
