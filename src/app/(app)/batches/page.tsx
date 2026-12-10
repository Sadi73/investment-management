"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Layers, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, StatusBadge, TableShell, bdt } from "@/components/ui-bits";
import { api, fmtDate, useMe } from "@/lib/client";

export default function BatchesPage() {
  const me = useMe();
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => {
    api("/api/batches").then(setRows);
  }, []);
  return (
    <div>
      <PageHeader
        title="Batches"
        subtitle={me.role === "admin" ? "All monthly investment batches." : "Batches you are part of."}
        actions={
          me.role === "admin" && (
            <Link href="/batches/new" className={buttonVariants()}>
              <Plus /> New batch
            </Link>
          )
        }
      />
      {rows && rows.length === 0 ? (
        <div className="soft-shadow rounded-2xl bg-card ring-1 ring-border">
          <EmptyState icon={Layers} title="No batches yet" />
        </div>
      ) : (
        <TableShell>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Name</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Contributions</TableHead>
                <TableHead className="pr-5 text-right">Realized P/L</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows?.map((b) => (
                <TableRow key={b.id} className="hover:bg-accent/40">
                  <TableCell className="pl-5">
                    <Link href={`/batches/${b.id}`} className="font-semibold text-primary hover:underline">
                      {b.name}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {fmtDate(b.startDate)} → {fmtDate(b.endDate)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={b.status} />
                  </TableCell>
                  <TableCell className="text-right">{b.totalUnits}</TableCell>
                  <TableCell className="text-right">{bdt(b.totalContribution)}</TableCell>
                  <TableCell className={`pr-5 text-right font-medium ${b.realizedNet > 0 ? "text-emerald-600" : b.realizedNet < 0 ? "text-rose-600" : ""}`}>
                    {bdt(b.realizedNet)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableShell>
      )}
    </div>
  );
}
