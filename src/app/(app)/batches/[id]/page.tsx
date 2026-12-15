import { Trash2 } from "lucide-react";
import { notFound } from "next/navigation";
import { AddMemberForm } from "@/components/add-member-form";
import { BackLink } from "@/components/back-link";
import { BatchHeader } from "@/components/batch-header";
import { ContributionForm } from "@/components/money-entry-form";
import { PaymentBadge } from "@/components/payment-badge";
import { Stat } from "@/components/stat";
import { UnitsDialog } from "@/components/units-dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getBatch, listAddableMembers } from "@/lib/batches";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";
import { deleteContribution } from "@/actions/batches";

export default async function BatchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const isFund = batch.type === "fund";
  const open = batch.status === "active";
  const canAddMember = open && (isFund || batch.members.length === 0);
  const addable = canAddMember ? await listAddableMembers(id) : [];

  return (
    <div className="max-w-5xl space-y-6">
      <BackLink href="/batches" label="Back to batches" />
      <BatchHeader batch={batch} />

      <div className="grid gap-3 sm:grid-cols-3">
        {batch.totalToPay !== null && <Stat label="Total to collect" value={formatMoney(batch.totalToPay)} />}
        <Stat label="Total collected" value={formatMoney(batch.totalCollected)} />
        {batch.totalDue !== null && <Stat label="Still due" value={formatMoney(batch.totalDue)} />}
        {isFund && <Stat label="Total units" value={batch.totalUnits} />}
        <Stat label="Members" value={batch.members.length} />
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
                {isFund && <TableHead className="text-right">Due</TableHead>}
                {isFund && <TableHead>Status</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {batch.members.map((m) => (
                <TableRow key={m.userId}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  {isFund && <TableCell>{open && batch.unitAmount ? <UnitsDialog batchId={id} userId={m.userId} name={m.name} units={m.units} unitAmount={batch.unitAmount} contributed={m.contributed} /> : m.units}</TableCell>}
                  {isFund && <TableCell className="text-right">{formatMoney(m.toPay ?? 0)}</TableCell>}
                  <TableCell className="text-right">{formatMoney(m.contributed)}</TableCell>
                  {isFund && <TableCell className="text-right">{formatMoney(m.due ?? 0)}</TableCell>}
                  {isFund && <TableCell><PaymentBadge payment={m.payment} /></TableCell>}
                </TableRow>
              ))}
              {batch.members.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">No members yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {canAddMember && <AddMemberForm batchId={id} isFund={isFund} options={addable} />}
      </section>

      {open && (
        <ContributionForm
          batchId={id}
          unitAmount={batch.unitAmount}
          members={batch.members.map((m) => ({
            userId: m.userId,
            name: m.name,
            // Fund: what the member still owes for their units. Individual: no limit.
            due: m.due,
          }))}
        />
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Deposits</h2>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                {open && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {batch.deposits.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.date}</TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell className="text-muted-foreground">{d.note}</TableCell>
                  <TableCell className="text-right">{formatMoney(d.amount)}</TableCell>
                  {open && (
                    <TableCell className="text-right">
                      <form action={deleteContribution.bind(null, id, d.id)}>
                        <Button type="submit" variant="ghost" size="icon" aria-label="Delete deposit" className="cursor-pointer">
                          <Trash2 />
                        </Button>
                      </form>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {batch.deposits.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">No deposits yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
