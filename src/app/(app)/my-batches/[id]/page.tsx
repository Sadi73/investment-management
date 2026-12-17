import { notFound } from "next/navigation";
import { TransactionTable } from "@/components/transaction-table";
import { getMemberBatch } from "@/lib/batches";
import { requireMember } from "@/lib/session";

/** Transactions: only this member's own deposits and withdrawals. */
export default async function MyTransactionsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireMember();
  const { id } = await params;
  const batch = await getMemberBatch(id, user.id);
  if (!batch) notFound();

  return (
    <div className="space-y-6">
      <TransactionTable title="My deposits" rows={batch.deposits} emptyText="No deposits yet." />
      <TransactionTable title="My withdrawals" rows={batch.withdrawals} emptyText="No withdrawals yet." />
    </div>
  );
}
