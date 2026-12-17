import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BatchSummary } from "@/lib/batches";
import { formatMoney } from "@/lib/utils";

/**
 * `basePath` is where a row links to: "/batches" (admin) or "/my-batches" (member).
 * A row with `mine` (member view) shows the member's own money instead of the batch's members and total.
 */
export function BatchTable({ batches, basePath }: { batches: (BatchSummary & { mine?: { contributed: number; balance: number } })[]; basePath: string }) {
  const isMember = batches.some((b) => b.mine);
  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Started</TableHead>
            {!isMember && <TableHead>Members</TableHead>}
            <TableHead className="text-right">{isMember ? "My contribution" : "Collected"}</TableHead>
            {isMember && <TableHead className="text-right">My balance</TableHead>}
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {batches.map((b) => (
            <TableRow key={b.id}>
              <TableCell className="font-medium">
                <Link href={`${basePath}/${b.id}`} className="hover:underline">{b.name}</Link>
              </TableCell>
              <TableCell className="capitalize">{b.type}</TableCell>
              <TableCell>{b.startDate}</TableCell>
              {!isMember && <TableCell>{b.members}</TableCell>}
              <TableCell className="text-right">{formatMoney(b.mine ? b.mine.contributed : b.collected)}</TableCell>
              {b.mine && <TableCell className="text-right">{formatMoney(b.mine.balance)}</TableCell>}
              <TableCell className="capitalize">{b.status}</TableCell>
            </TableRow>
          ))}
          {batches.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">No batches yet.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
