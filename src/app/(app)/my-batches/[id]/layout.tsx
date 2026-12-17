import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BatchHeader } from "@/components/batch-header";
import { BatchTabs } from "@/components/batch-tabs";
import { PaymentBadge } from "@/components/payment-badge";
import { Stat } from "@/components/stat";
import { getMemberBatch } from "@/lib/batches";
import { requireMember } from "@/lib/session";
import { formatMoney } from "@/lib/utils";

const TABS = [
  { href: "", label: "Transactions" },
  { href: "/stocks", label: "Stocks" },
];

/** Header, the member's own figures and tabs shared by every section of a batch. */
export default async function MyBatchLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const user = await requireMember();
  const { id } = await params;
  const batch = await getMemberBatch(id, user.id); // cached: the page below reuses this result
  if (!batch) notFound();

  return (
    <div className="space-y-6">
      <BackLink href="/my-batches" label="Back to my batches" />
      <BatchHeader batch={batch} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {batch.type === "fund" && <Stat label="My units" value={`${batch.units} of ${batch.totalUnits}`} />}
        {batch.toPay !== null && <Stat label="I have to pay" value={formatMoney(batch.toPay)} />}
        <Stat label="My contribution" value={formatMoney(batch.contributed)} />
        <Stat label="My withdrawals" value={formatMoney(batch.withdrawn)} />
        {batch.profit !== null && <Stat label="My profit / loss" value={formatMoney(batch.profit)} />}
        <Stat label="My balance" value={formatMoney(batch.balance)} />
        {batch.due !== null && <Stat label="Still due from me" value={formatMoney(batch.due)} />}
      </div>
      {batch.payment && (
        <p className="text-sm text-muted-foreground">
          Payment status: <PaymentBadge payment={batch.payment} />
        </p>
      )}

      <BatchTabs base={`/my-batches/${id}`} tabs={TABS} />
      {children}
    </div>
  );
}
