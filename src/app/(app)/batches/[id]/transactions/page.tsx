import { notFound } from "next/navigation";
import { Modal } from "@/components/modal";
import { MoneyEntryForm } from "@/components/money-entry-form";
import { TransactionTable } from "@/components/transaction-table";
import { getBatch } from "@/lib/batches";
import { deleteContribution, deleteWithdrawal } from "@/actions/batches";

export default async function BatchTransactionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const open = batch.status === "active";
  const members = batch.members.map((m) => ({ userId: m.userId, name: m.name, due: m.due, held: m.held }));

  return (
    <div className="space-y-6">
      <TransactionTable
        title={`Deposits (${batch.deposits.length})`}
        rows={batch.deposits}
        emptyText="No deposits yet."
        action={
          open && (
            <Modal title="Record a deposit" triggerLabel="Deposit">
              <MoneyEntryForm kind="deposit" batchId={id} unitAmount={batch.unitAmount} members={members} />
            </Modal>
          )
        }
        remove={open ? deleteContribution.bind(null, id) : undefined}
      />
      <TransactionTable
        title={`Withdrawals (${batch.withdrawals.length})`}
        rows={batch.withdrawals}
        emptyText="No withdrawals yet."
        action={
          open && (
            <Modal title="Record a withdrawal" triggerLabel="Withdraw">
              <MoneyEntryForm kind="withdrawal" batchId={id} unitAmount={batch.unitAmount} members={members} />
            </Modal>
          )
        }
        remove={open ? deleteWithdrawal.bind(null, id) : undefined}
      />
    </div>
  );
}
