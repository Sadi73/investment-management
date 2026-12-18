import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BatchForm } from "@/components/batch-form";
import { BatchHeader } from "@/components/batch-header";
import { Modal } from "@/components/modal";
import { ADMIN_TABS, BatchTabs } from "@/components/batch-tabs";
import { Stat } from "@/components/stat";
import { batchLocks } from "@/lib/batch-rules";
import { getBatch } from "@/lib/batches";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";

/** Header, key figures and tabs shared by every section of a batch. */
export default async function BatchLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const batch = await getBatch(id); // cached: the page below reuses this result
  if (!batch) notFound();

  const locks = batchLocks({
    type: batch.type,
    memberCount: batch.members.length,
    moneyDates: [...batch.deposits, ...batch.withdrawals].map((row) => row.date),
    tradeDates: batch.lots.map((lot) => lot.date),
  });
  const values = { name: batch.name, type: batch.type as "individual" | "fund", unitAmount: batch.unitAmount, startDate: batch.startDate };

  return (
    <div className="space-y-6">
      <BackLink href="/batches" label="Back to batches" />
      <BatchHeader
        batch={batch}
        action={
          batch.status === "active" && (
            <Modal title="Edit batch" triggerLabel="Edit batch" icon="edit">
              <BatchForm edit={{ id, values, locks }} />
            </Modal>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {batch.totalToPay !== null && <Stat label="Total to collect" value={formatMoney(batch.totalToPay)} />}
        <Stat label="Total collected" value={formatMoney(batch.totalCollected)} />
        {batch.totalDue !== null && <Stat label="Still due" value={formatMoney(batch.totalDue)} />}
        <Stat label="Total withdrawn" value={formatMoney(batch.totalWithdrawn)} />
        <Stat label="Cash balance" value={formatMoney(batch.cash)} />
        <Stat label="Invested in stocks" value={formatMoney(batch.invested)} />
        <Stat label="Realized profit / loss" value={formatMoney(batch.realized)} />
      </div>

      <BatchTabs base={`/batches/${id}`} tabs={ADMIN_TABS} />
      {children}
    </div>
  );
}
