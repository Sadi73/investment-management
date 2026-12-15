import { notFound } from "next/navigation";
import { AddMemberForm } from "@/components/add-member-form";
import { BackLink } from "@/components/back-link";
import { BatchHeader } from "@/components/batch-header";
import { MoneyEntryForm } from "@/components/money-entry-form";
import { PaymentBadge } from "@/components/payment-badge";
import { Stat } from "@/components/stat";
import { UnitsDialog } from "@/components/units-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TransactionTable } from "@/components/transaction-table";
import { getBatch, listAddableMembers } from "@/lib/batches";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";
import { deleteContribution, deleteWithdrawal } from "@/actions/batches";

export default async function BatchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const isFund = batch.type === "fund";
  const open = batch.status === "active";
  const canAddMember = open && (isFund || batch.members.length === 0);
  const addable = canAddMember ? await listAddableMembers(id) : [];
  const formMembers = batch.members.map((m) => ({ userId: m.userId, name: m.name, due: m.due, held: m.held }));

  return (
    <div className="max-w-5xl space-y-6">
      <BackLink href="/batches" label="Back to batches" />
      <BatchHeader batch={batch} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Members" value={batch.members.length} />
        {isFund && <Stat label="Total units" value={batch.totalUnits} />}
        {batch.totalToPay !== null && <Stat label="Total to collect" value={formatMoney(batch.totalToPay)} />}
        <Stat label="Total collected" value={formatMoney(batch.totalCollected)} />
        {batch.totalDue !== null && <Stat label="Still due" value={formatMoney(batch.totalDue)} />}
        <Stat label="Total withdrawn" value={formatMoney(batch.totalWithdrawn)} />
        <Stat label="Cash balance" value={formatMoney(batch.cash)} />
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">Members</h2>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                {isFund && <TableHead>Units</TableHead>}
                {isFund && <TableHead className="text-right">To pay</TableHead>}
                <TableHead className="text-right">Contributed</TableHead>
                <TableHead className="text-right">Withdrawn</TableHead>
                {isFund ? <TableHead className="text-right">Due</TableHead> : <TableHead className="text-right">Balance</TableHead>}
                {isFund && <TableHead>Status</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {batch.members.map((m) => (
                <TableRow key={m.userId}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  {isFund && <TableCell>{open && batch.unitAmount ? <UnitsDialog batchId={id} userId={m.userId} name={m.name} units={m.units} unitAmount={batch.unitAmount} paid={m.held} /> : m.units}</TableCell>}
                  {isFund && <TableCell className="text-right">{formatMoney(m.toPay ?? 0)}</TableCell>}
                  <TableCell className="text-right">{formatMoney(m.contributed)}</TableCell>
                  <TableCell className="text-right">{formatMoney(m.withdrawn)}</TableCell>
                  <TableCell className="text-right">{formatMoney(isFund ? (m.due ?? 0) : m.held)}</TableCell>
                  {isFund && <TableCell><PaymentBadge payment={m.payment} /></TableCell>}
                </TableRow>
              ))}
              {batch.members.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-6 text-center text-muted-foreground">No members yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {canAddMember && <AddMemberForm batchId={id} isFund={isFund} options={addable} />}
      </section>

      {open && (
        <div className="grid gap-4 lg:grid-cols-2">
          <MoneyEntryForm kind="deposit" batchId={id} unitAmount={batch.unitAmount} members={formMembers} />
          <MoneyEntryForm kind="withdrawal" batchId={id} unitAmount={batch.unitAmount} members={formMembers} />
        </div>
      )}

      <TransactionTable
        title="Deposits"
        rows={batch.deposits}
        emptyText="No deposits yet."
        remove={open ? deleteContribution.bind(null, id) : undefined}
      />
      <TransactionTable
        title="Withdrawals"
        rows={batch.withdrawals}
        emptyText="No withdrawals yet."
        remove={open ? deleteWithdrawal.bind(null, id) : undefined}
      />
    </div>
  );
}
