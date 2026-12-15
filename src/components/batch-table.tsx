import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BatchSummary } from "@/lib/batches";
import { formatMoney } from "@/lib/utils";

/** `basePath` is where a row links to: "/batches" (admin) or "/my-batches" (member). */
export function BatchTable({ batches, basePath }: { batches: BatchSummary[]; basePath: string }) {
  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Started</TableHead>
            <TableHead>Members</TableHead>
            <TableHead className="text-right">Collected</TableHead>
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
              <TableCell>{b.members}</TableCell>
              <TableCell className="text-right">{formatMoney(b.collected)}</TableCell>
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
