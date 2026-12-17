// Pure trade maths, shared by the server actions and the data layer.
// Every buy is its own lot. A sell always names the lot it sells from, so lots never mix.

export type TradeLike = {
  id: string;
  type: "buy" | "sell";
  stock: string;
  quantity: number;
  price: number;
  /** How the commission is given: "percent" of price × quantity (0.45 = 0.45%), or a "fixed" amount in taka. */
  chargeType: "percent" | "fixed";
  chargeValue: number;
  note?: string;
  /** Sell only: id of the buy it sells from. */
  lot?: string | null;
  /** yyyy-mm-dd */
  date: string;
};

/** Rounds to 2 decimals so sums of taka amounts do not drift. */
export const round = (value: number) => Math.round(value * 100) / 100;

type Priced = Pick<TradeLike, "quantity" | "price" | "chargeType" | "chargeValue">;

/** The commission in taka: a fixed amount, or a percentage of the trade value (price × quantity). */
export const chargeAmount = (t: Priced) =>
  round(t.chargeType === "fixed" ? t.chargeValue : (t.quantity * t.price * t.chargeValue) / 100);

/** Effect of one trade on the batch's cash: a buy spends price × quantity + charge, a sell receives it minus the charge. */
export const cashEffect = (t: Priced & Pick<TradeLike, "type">) =>
  round(t.type === "buy" ? -(t.quantity * t.price + chargeAmount(t)) : t.quantity * t.price - chargeAmount(t));

export type Sale = {
  id: string;
  date: string;
  quantity: number;
  price: number;
  chargeType: "percent" | "fixed";
  chargeValue: number;
  charge: number;
  total: number;
  /** Profit or loss of this sell: what it brought in minus the cost of the shares sold. */
  realized: number;
};

export type Lot = {
  id: string;
  stock: string;
  date: string;
  quantity: number;
  price: number;
  chargeType: "percent" | "fixed";
  chargeValue: number;
  /** The commission in taka. */
  charge: number;
  note: string;
  /** What the buy cost: price × quantity + charge. */
  cost: number;
  sold: number;
  remaining: number;
  /** Cost of the shares still held (the buy charge is shared out by quantity). */
  invested: number;
  sales: Sale[];
  /** Profit or loss of the shares already sold. */
  realized: number;
  /** realized as a percentage of the cost of the shares sold, or null before any sale. */
  realizedPercent: number | null;
};

/**
 * Groups trades into lots. `error` is set for the first impossible trade (a sell with no lot,
 * before its buy, or bigger than what the lot still holds); that trade is skipped.
 */
export function buildLots(trades: TradeLike[]) {
  // Oldest first; on the same day a buy comes before a sell.
  const ordered = [...trades].sort((a, b) => a.date.localeCompare(b.date) || Number(a.type === "sell") - Number(b.type === "sell"));
  const lots = new Map<string, Lot>();
  let error: string | null = null;

  for (const t of ordered) {
    if (t.type === "buy") {
      lots.set(t.id, {
        id: t.id,
        stock: t.stock,
        date: t.date,
        quantity: t.quantity,
        price: t.price,
        chargeType: t.chargeType,
        chargeValue: t.chargeValue,
        charge: chargeAmount(t),
        note: t.note ?? "",
        cost: round(t.quantity * t.price + chargeAmount(t)),
        sold: 0,
        remaining: t.quantity,
        invested: 0,
        sales: [],
        realized: 0,
        realizedPercent: null,
      });
      continue;
    }
    const lot = t.lot ? lots.get(t.lot) : undefined;
    if (!lot) {
      error ??= `A sell of ${t.stock} on ${t.date} has no buy to sell from. Delete the sell first.`;
      continue;
    }
    if (t.quantity > lot.remaining) {
      error ??= `Cannot sell ${t.quantity} of ${lot.stock} (bought ${lot.date}): only ${lot.remaining} left`;
      continue;
    }
    lot.sold += t.quantity;
    lot.remaining -= t.quantity;
    const total = round(t.quantity * t.price - chargeAmount(t));
    const costOfSold = (lot.cost * t.quantity) / lot.quantity; // the buy charge is shared out by quantity
    lot.sales.push({ id: t.id, date: t.date, quantity: t.quantity, price: t.price, chargeType: t.chargeType, chargeValue: t.chargeValue, charge: chargeAmount(t), total, realized: round(total - costOfSold) });
  }

  const result = [...lots.values()].map((lot) => {
    const costOfSold = (lot.cost * lot.sold) / lot.quantity;
    const realized = round(lot.sales.reduce((sum, s) => sum + s.realized, 0));
    return {
      ...lot,
      invested: round((lot.cost * lot.remaining) / lot.quantity),
      realized,
      realizedPercent: lot.sold > 0 && costOfSold > 0 ? round((realized / costOfSold) * 100) : null,
    };
  });

  return { lots: result, error };
}
