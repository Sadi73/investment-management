import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentBadge } from "@/components/payment-badge";
import { TransactionTable } from "@/components/transaction-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getBatch } from "@/lib/batches";
import { formatMoney } from "@/lib/utils";

const RECENT = 5;

/** Overview: who still has to pay, and the latest money movements. */
export default async function BatchOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const owing = batch.members.filter((m) => m.due && m.due > 0);

  return (
    <div className="space-y-6">
      {batch.type === "fund" && (
        <section className="space-y-2">
          <h2 className="font-semibold">Payments due</h2>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Due</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {owing.map((m) => (
                  <TableRow key={m.userId}>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell><PaymentBadge payment={m.payment} /></TableCell>
                    <TableCell className="text-right">{formatMoney(m.due ?? 0)}</TableCell>
                  </TableRow>
                ))}
                {owing.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                      {batch.members.length === 0 ? "No members yet." : "Everyone has paid."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      <TransactionTable title="Recent deposits" rows={batch.deposits.slice(0, RECENT)} emptyText="No deposits yet." />
      <TransactionTable title="Recent withdrawals" rows={batch.withdrawals.slice(0, RECENT)} emptyText="No withdrawals yet." />

      <p className="text-sm text-muted-foreground">
        See everything under{" "}
        <Link href={`/batches/${id}/transactions`} className="underline">Transactions</Link> and{" "}
        <Link href={`/batches/${id}/members`} className="underline">Members</Link>.
      </p>
    </div>
  );
}
