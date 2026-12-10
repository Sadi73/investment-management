"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Boxes, Coins, Layers, Percent, PiggyBank, ShoppingCart, Tag, TrendingUp, Users, Wallet } from "lucide-react";
import { EmptyState, PageHeader, Panel, Stat, StatusBadge, bdt, tone } from "@/components/ui-bits";
import { api, fmtDate, useMe } from "@/lib/client";

export default function Dashboard() {
  const me = useMe();
  const admin = me.role === "admin";
  const [d, setD] = useState<any>(null);
  const [batches, setBatches] = useState<any[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/batches").then(setBatches).catch((e) => setErr(e.message));
    if (admin) api("/api/dashboard").then(setD).catch((e) => setErr(e.message));
  }, [admin]);

  const totalMine = (batches ?? []).reduce((a, b) => a + (b.myContribution ?? 0), 0);
  const resultMine = (batches ?? []).reduce((a, b) => a + (b.myResult ?? 0), 0);

  return (
    <div>
      <PageHeader
        title={`Hello, ${me.name.split(" ")[0]} 👋`}
        subtitle={admin ? "Here's how all your batches are performing." : "Here's an overview of your investments."}
      />
      {err && <p className="mb-4 text-sm text-rose-700">{err}</p>}

      {admin && d && (
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Members" value={d.members} icon={Users} />
          <Stat label="Active batches" value={`${d.activeBatches} / ${d.batches}`} icon={Layers} />
          <Stat label="Total contributions" value={bdt(d.totalContribution)} icon={PiggyBank} />
          <Stat label="Realized profit / loss" value={bdt(d.realizedNet)} icon={TrendingUp} tone={tone(d.realizedNet)} />
          <Stat label="Purchases" value={bdt(d.purchaseAmount)} sub={`${d.purchaseCount} records`} icon={ShoppingCart} />
          <Stat label="Sales" value={bdt(d.sellingAmount)} sub={`${d.saleCount} records`} icon={Tag} />
          <Stat label="Total commissions" value={bdt(d.totalCommission)} icon={Percent} tone="amber" />
          <Stat label="Unsold inventory (cost)" value={bdt(d.unsoldInventoryCost)} sub={`${d.unsoldCount} items`} icon={Boxes} />
        </div>
      )}

      {!admin && batches && batches.length > 0 && (
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
          <Stat label="My batches" value={batches.length} icon={Layers} />
          <Stat label="Total contributed" value={bdt(totalMine)} icon={Wallet} />
          <Stat label="Total result (profit / loss)" value={bdt(resultMine)} icon={Coins} tone={tone(resultMine)} />
        </div>
      )}

      <h2 className="mb-3 text-lg font-semibold">{admin ? "Batches" : "My batches"}</h2>
      {batches === null ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : batches.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Layers}
            title="No batches yet"
            text={admin ? "Create your first monthly batch to get started." : "You haven't been added to any batch yet."}
          />
        </Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {batches.map((b) => (
            <Link key={b.id} href={`/batches/${b.id}`} className="group">
              <div className="soft-shadow h-full rounded-2xl bg-card p-5 ring-1 ring-border transition group-hover:-translate-y-0.5 group-hover:ring-primary/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold">{b.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {fmtDate(b.startDate)} → {fmtDate(b.endDate)}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  {admin ? (
                    <>
                      <Mini label="Members" value={b.memberCount} />
                      <Mini label="Contributions" value={bdt(b.totalContribution)} />
                      <Mini label="Realized P/L" value={bdt(b.realizedNet)} t={tone(b.realizedNet)} />
                    </>
                  ) : (
                    <>
                      <Mini label="My units" value={b.myUnits} />
                      <Mini label="Contribution" value={bdt(b.myContribution)} />
                      <Mini label="My result" value={bdt(b.myResult)} t={tone(b.myResult)} />
                    </>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-primary">
                  Open batch <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Mini({ label, value, t }: { label: string; value: React.ReactNode; t?: "pos" | "neg" | "brand" | "amber" }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`font-semibold ${t === "pos" ? "text-emerald-600" : t === "neg" ? "text-rose-600" : ""}`}>{value}</div>
    </div>
  );
}

