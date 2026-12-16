import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/utils";

type Row = { id: string; date: string; name?: string; note: string; amount: number };

type Props = {
  title: string;
  rows: Row[];
  emptyText: string;
  /** Shown at the right of the title, e.g. an "add" button. */
  action?: React.ReactNode;
  /** Admin only: delete one row by id. Leave out for a read-only table. */
  remove?: (id: string) => Promise<void>;
};

/** Deposits and withdrawals are listed the same way. `name` is shown only when rows carry one (admin view). */
export function TransactionTable({ title, rows, emptyText, action, remove }: Props) {
  const showName = rows.some((r) => r.name);
  const columns = 3 + (showName ? 1 : 0) + (remove ? 1 : 0);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              {showName && <TableHead>Member</TableHead>}
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {remove && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.date}</TableCell>
                {showName && <TableCell>{row.name}</TableCell>}
                <TableCell className="text-muted-foreground">{row.note}</TableCell>
                <TableCell className="text-right">{formatMoney(row.amount)}</TableCell>
                {remove && (
                  <TableCell className="text-right">
                    <form action={remove.bind(null, row.id)}>
                      <Button type="submit" variant="ghost" size="icon" aria-label="Delete" className="cursor-pointer">
                        <Trash2 />
                      </Button>
                    </form>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns} className="py-6 text-center text-muted-foreground">{emptyText}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
