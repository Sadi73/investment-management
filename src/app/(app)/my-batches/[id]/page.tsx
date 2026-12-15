import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BatchHeader } from "@/components/batch-header";
import { Stat } from "@/components/stat";
import { TransactionTable } from "@/components/transaction-table";
import { getMemberBatch } from "@/lib/batches";
import { requireMember } from "@/lib/session";
import { formatMoney } from "@/lib/utils";

export default async function MyBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireMember();
  const { id } = await params;
  const batch = await getMemberBatch(id, user.id);
  if (!batch) notFound();

  return (
    <div className="max-w-5xl space-y-6">
      <BackLink href="/my-batches" label="Back to my batches" />
      <BatchHeader batch={batch} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="My contribution" value={formatMoney(batch.contributed)} />
        <Stat label="My withdrawals" value={formatMoney(batch.withdrawn)} />
        <Stat label="My balance" value={formatMoney(batch.balance)} />
        {batch.type === "fund" && <Stat label="My units" value={`${batch.units} of ${batch.totalUnits}`} />}
        <Stat label="Batch total collected" value={formatMoney(batch.totalCollected)} />
      </div>

      <TransactionTable title="My deposits" rows={batch.deposits} emptyText="No deposits yet." />
      <TransactionTable title="My withdrawals" rows={batch.withdrawals} emptyText="No withdrawals yet." />
    </div>
  );
}
