import { notFound } from "next/navigation";
import { StockTable, TradeHistory } from "@/components/trade-tables";
import { getMemberBatch } from "@/lib/batches";
import { requireMember } from "@/lib/session";

/** The batch's investments, read-only. The figures are in the layout above the tabs. */
export default async function MyBatchStocksPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireMember();
  const { id } = await params;
  const batch = await getMemberBatch(id, user.id);
  if (!batch) notFound();

  return (
    <div className="space-y-6">
      <StockTable lots={batch.lots} />
      <TradeHistory lots={batch.lots} />
    </div>
  );
}
