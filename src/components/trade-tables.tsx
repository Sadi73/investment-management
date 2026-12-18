import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Lot } from "@/lib/trades";
import { cn, formatMoney } from "@/lib/utils";

/** Profit green, loss red. */
const Profit = ({ value }: { value: number }) => (
  <span className={cn("font-medium", value > 0 && "text-green-600", value < 0 && "text-destructive")}>
    {value > 0 ? "+" : ""}
    {formatMoney(value)}
  </span>
);

type StockTableProps = {
  lots: Lot[];
  /** Shown at the right of the title, e.g. Buy / Sell buttons. */
  action?: React.ReactNode;
  /** Admin: an extra cell per row, e.g. an edit button. Leave out for a read-only table. */
  rowAction?: (lot: Lot) => React.ReactNode;
};

/** Stocks the batch holds right now, one row per purchase (lot). */
export function StockTable({ lots, action, rowAction }: StockTableProps) {
  const onHand = lots.filter((l) => l.remaining > 0);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Stocks ({onHand.length})</h2>
        {action}
      </div>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Stock</TableHead>
              <TableHead>Bought on</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Buy price</TableHead>
              <TableHead className="text-right">Commission</TableHead>
              <TableHead className="text-right">Invested</TableHead>
              {rowAction && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {onHand.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium">{l.stock}</TableCell>
                <TableCell>{l.date}</TableCell>
                <TableCell className="text-right">
                  {l.remaining}
                  {l.sold > 0 && <span className="text-xs text-muted-foreground"> of {l.quantity}</span>}
                </TableCell>
                <TableCell className="text-right">{formatMoney(l.price)}</TableCell>
                <TableCell className="text-right">
                  {l.charge ? formatMoney(l.charge) : "—"}
                  {l.chargeType === "percent" && l.chargeValue > 0 && <span className="block text-xs text-muted-foreground">{l.chargeValue}%</span>}
                </TableCell>
                <TableCell className="text-right">{formatMoney(l.invested)}</TableCell>
                {rowAction && <TableCell className="text-right">{rowAction(l)}</TableCell>}
              </TableRow>
            ))}
            {onHand.length === 0 && (
              <TableRow>
                <TableCell colSpan={rowAction ? 7 : 6} className="py-6 text-center text-muted-foreground">No stocks on hand.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

const charge = (type: "percent" | "fixed", value: number, amount: number) =>
  !value ? "" : type === "percent" ? ` · commission ${value}% (${formatMoney(amount)})` : ` · commission ${formatMoney(amount)}`;

/** Every buy and sell, lot by lot (oldest lot first): the buy, then the sells made from it. */
export function TradeHistory({ lots }: { lots: Lot[] }) {
  const rows = [...lots]
    .sort((x, y) => x.date.localeCompare(y.date) || x.id.localeCompare(y.id))
    .flatMap((l) => [
      { id: l.id, stock: l.stock, date: l.date, detail: `Buy · ${l.quantity} sh × ${formatMoney(l.price)}${charge(l.chargeType, l.chargeValue, l.charge)}`, buy: l.cost, sell: null, profit: null, note: l.note },
      ...l.sales.map((sale) => ({
        id: sale.id,
        stock: l.stock,
        date: sale.date,
        detail: `Sell · ${sale.quantity} sh × ${formatMoney(sale.price)}${charge(sale.chargeType, sale.chargeValue, sale.charge)}`,
        buy: null,
        sell: sale.total,
        profit: sale.realized,
        note: sale.note,
      })),
    ]);

  return (
    <section className="space-y-2">
      <h2 className="font-semibold">Trade history ({rows.length})</h2>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Buy</TableHead>
              <TableHead className="text-right">Sell</TableHead>
              <TableHead className="text-right">Profit / Loss</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <p className="font-medium">{row.stock}</p>
                  <p className="text-xs text-muted-foreground">{row.detail}</p>
                  {row.note && <p className="text-xs text-muted-foreground italic">Note: {row.note}</p>}
                </TableCell>
                <TableCell>{row.date}</TableCell>
                <TableCell className="text-right">{row.buy !== null && formatMoney(row.buy)}</TableCell>
                <TableCell className="text-right">{row.sell !== null && formatMoney(row.sell)}</TableCell>
                <TableCell className="text-right">{row.profit !== null && <Profit value={row.profit} />}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">No trades yet.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
