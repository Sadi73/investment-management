import { notFound } from "next/navigation";
import { Modal } from "@/components/modal";
import { StockTable, TradeHistory } from "@/components/trade-tables";
import { TradeForm } from "@/components/trade-form";
import { getBatch } from "@/lib/batches";
import { formatMoney } from "@/lib/utils";

export default async function BatchTradesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const open = batch.status === "active";
  const sellable = batch.lots
    .filter((l) => l.remaining > 0)
    .map((l) => ({
      id: l.id,
      label: `${l.stock} · ${l.date} · ${l.remaining} left of ${l.quantity} @ ${formatMoney(l.price)}`,
    }));

  return (
    <div className="space-y-6">
      <StockTable
        lots={batch.lots}
        action={
          open && (
            <div className="flex gap-2">
              <Modal title="Record a buy" triggerLabel="Buy">
                <TradeForm kind="buy" batchId={id} />
              </Modal>
              <Modal title="Record a sell" triggerLabel="Sell" variant="outline">
                <TradeForm kind="sell" batchId={id} lots={sellable} />
              </Modal>
            </div>
          )
        }
        rowAction={
          open
            ? (l) => (
                <Modal title={`Edit ${l.stock}`} triggerLabel={`Edit ${l.stock}`} icon="edit">
                  <TradeForm
                    kind="buy"
                    batchId={id}
                    edit={{ id: l.id, stock: l.stock, quantity: l.quantity, price: l.price, chargeType: l.chargeType, chargeValue: l.chargeValue, date: l.date, note: l.note }}
                  />
                </Modal>
              )
            : undefined
        }
      />
      <TradeHistory lots={batch.lots} />
    </div>
  );
}
