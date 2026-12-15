import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { BatchHeader } from "@/components/batch-header";
import { Stat } from "@/components/stat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
        {batch.type === "fund" && <Stat label="My units" value={`${batch.units} of ${batch.totalUnits}`} />}
        <Stat label="Batch total collected" value={formatMoney(batch.totalCollected)} />
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">My deposits</h2>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batch.deposits.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>{d.date}</TableCell>
                  <TableCell className="text-muted-foreground">{d.note}</TableCell>
                  <TableCell className="text-right">{formatMoney(d.amount)}</TableCell>
                </TableRow>
              ))}
              {batch.deposits.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">No deposits yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
