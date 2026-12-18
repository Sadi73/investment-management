import { notFound } from "next/navigation";
import { AddMemberForm } from "@/components/add-member-form";
import { Modal } from "@/components/modal";
import { PaymentBadge } from "@/components/payment-badge";
import { RemoveMemberButton } from "@/components/remove-member-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UnitsDialog } from "@/components/units-dialog";
import { getBatch, listAddableMembers } from "@/lib/batches";
import { formatMoney } from "@/lib/utils";

export default async function BatchMembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const isFund = batch.type === "fund";
  const open = batch.status === "active";
  const canAddMember = open && (isFund || batch.members.length === 0);
  const addable = canAddMember ? await listAddableMembers(id) : [];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Members ({batch.members.length})</h2>
        {canAddMember && (
          <Modal title="Add a member" triggerLabel="Add member">
            <AddMemberForm batchId={id} isFund={isFund} options={addable} />
          </Modal>
        )}
      </div>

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
              {isFund && open && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {batch.members.map((m) => (
              <TableRow key={m.userId}>
                <TableCell className="font-medium">{m.name}</TableCell>
                {isFund && (
                  <TableCell>
                    {open && batch.unitAmount ? (
                      <UnitsDialog batchId={id} userId={m.userId} name={m.name} units={m.units} unitAmount={batch.unitAmount} paid={m.held} />
                    ) : (
                      m.units
                    )}
                  </TableCell>
                )}
                {isFund && <TableCell className="text-right">{formatMoney(m.toPay ?? 0)}</TableCell>}
                <TableCell className="text-right">{formatMoney(m.contributed)}</TableCell>
                <TableCell className="text-right">{formatMoney(m.withdrawn)}</TableCell>
                <TableCell className="text-right">{formatMoney(isFund ? (m.due ?? 0) : m.held)}</TableCell>
                {isFund && <TableCell><PaymentBadge payment={m.payment} /></TableCell>}
                {isFund && open && (
                  <TableCell className="text-right">
                    {/* Only someone who has not paid anything can be removed. */}
                    {m.contributed === 0 && m.withdrawn === 0 && <RemoveMemberButton batchId={id} userId={m.userId} name={m.name} />}
                  </TableCell>
                )}
              </TableRow>
            ))}
            {batch.members.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-6 text-center text-muted-foreground">No members yet.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
