"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  Boxes, CalendarRange, Check, CircleDollarSign, Coins, Lock, LockOpen, PiggyBank, Pencil, Percent, Receipt,
  ShoppingCart, Tag, Trash2, TrendingUp, Users, Wallet, X,
} from "lucide-react";
import { cn } from "cn";
import { Field } from "@/components/form";
import {
  Avatar, EmptyState, ErrorMsg, Pager, Panel, Stat, StatusBadge, SubmitButton, TableShell, bdt, selectCls, tone,
} from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, fmtDate, useMe } from "@/lib/client";
import { addMemberForm, purchaseForm, saleForm, unitsForm } from "@/lib/forms";
import { UNIT_PAISA, commissionOf, paisaToInput, toPaisa } from "@/lib/money";

const TABS = [
  { key: "Overview", icon: TrendingUp },
  { key: "Members", icon: Users },
  { key: "Purchases", icon: ShoppingCart },
  { key: "Sales", icon: Tag },
  { key: "Inventory", icon: Boxes },
] as const;
type Tab = (typeof TABS)[number]["key"];
const today = () => new Date().toISOString().slice(0, 10);
const plTone = (n: number) => (n > 0 ? "text-emerald-600" : n < 0 ? "text-rose-600" : "");

export default function BatchPage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const admin = me.role === "admin";
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<Tab>("Overview");
  const [v, setV] = useState(0);
  const reload = useCallback(() => setV((x) => x + 1), []);

  useEffect(() => {
    api(`/api/batches/${id}`)
      .then(setData)
      .catch((e) => setErr(e.message));
  }, [id, v]);

  if (err) return <ErrorMsg msg={err} />;
  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const { batch, summary } = data;
  const active = batch.status === "active";

  async function toggleStatus() {
    if (active && summary.unsoldCount > 0 && !confirm(`${summary.unsoldCount} purchase(s) are still unsold. Close the batch anyway? (You can reopen it later.)`)) return;
    try {
      await api(`/api/batches/${id}`, { method: "PATCH", body: { status: active ? "completed" : "active" } });
      toast.success(active ? "Batch closed (read-only)" : "Batch reopened");
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="brand-gradient relative overflow-hidden rounded-2xl p-6 text-white soft-shadow">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{batch.name}</h1>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium capitalize">{batch.status}</span>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-white/80">
              <CalendarRange className="size-4" />
              {fmtDate(batch.startDate)} → {fmtDate(batch.endDate)} · transactions stay attributed to this batch
            </p>
          </div>
          {admin && (
            <Button type="button" variant="secondary" onClick={toggleStatus}>
              {active ? <Lock /> : <LockOpen />}
              {active ? "Close batch" : "Reopen batch"}
            </Button>
          )}
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["Total units", summary.totalUnits],
            ["Contributions", bdt(summary.totalContribution)],
            ["Realized P/L", bdt(summary.realizedNet)],
            ["Unsold stock (cost)", bdt(summary.unsoldInventoryCost)],
          ].map(([l, val]) => (
            <div key={l as string}>
              <div className="text-xs text-white/70">{l}</div>
              <div className="text-lg font-semibold">{val}</div>
            </div>
          ))}
        </div>
      </div>
      {!active && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <Lock className="size-4" /> This batch is Completed and read-only{admin ? " — reopen it to make changes." : "."}
        </p>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition",
              tab === t.key ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <t.icon className="size-4" />
            {t.key}
          </button>
        ))}
      </div>

      {tab === "Overview" && <Overview data={data} />}
      {tab === "Members" && <MembersTab id={id} data={data} admin={admin} active={active} reload={reload} />}
      {tab === "Purchases" && <PurchasesTab id={id} admin={admin} active={active} reload={reload} v={v} />}
      {tab === "Sales" && <SalesTab id={id} admin={admin} active={active} reload={reload} v={v} />}
      {tab === "Inventory" && <InventoryTab id={id} summary={summary} v={v} />}
    </div>
  );
}

/* ---------------- Overview ---------------- */
function Overview({ data }: { data: any }) {
  const { summary: s, me } = data;
  const abs = Math.abs(s.investorPool) + Math.abs(s.businessShare);
  const invPct = abs ? (Math.abs(s.investorPool) / abs) * 100 : 50;
  return (
    <div className="space-y-6">
      {me && (
        <Panel title="My position" className="ring-primary/30">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="My units" value={me.unitCount} icon={Wallet} />
            <Stat label="My contribution" value={bdt(me.contributionAmount)} icon={PiggyBank} />
            <Stat label="My result (profit/loss share)" value={bdt(me.share)} icon={Coins} tone={tone(me.share)} />
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Purchase amount" value={bdt(s.purchaseAmount)} icon={ShoppingCart} />
        <Stat label="Purchase commission (0.45%)" value={bdt(s.purchaseCommission)} icon={Percent} tone="amber" />
        <Stat label="Total purchase cost" value={bdt(s.totalPurchaseCost)} icon={Receipt} />
        <Stat label="Selling amount" value={bdt(s.sellingAmount)} icon={Tag} />
        <Stat label="Selling commission (0.45%)" value={bdt(s.sellingCommission)} icon={Percent} tone="amber" />
        <Stat label="Net sale revenue" value={bdt(s.netSaleRevenue)} icon={CircleDollarSign} />
        <Stat label="Total commissions" value={bdt(s.totalCommission)} icon={Percent} tone="amber" />
        <Stat label="Unsold stock cost" value={bdt(s.unsoldInventoryCost)} sub={`${s.unsoldCount} item(s), excluded from P/L`} icon={Boxes} />
      </div>

      <Panel title="Realized result" description="Sold purchases only. Unsold inventory is excluded.">
        <div className="mb-5 flex flex-wrap items-baseline gap-3">
          <div className={cn("text-3xl font-bold tracking-tight", plTone(s.realizedNet))}>{bdt(s.realizedNet)}</div>
          <div className="text-sm text-muted-foreground">net {s.realizedNet < 0 ? "loss" : "profit"}</div>
        </div>
        <div className="mb-2 flex h-3 overflow-hidden rounded-full bg-muted">
          <div className="bg-indigo-500 transition-all" style={{ width: `${invPct}%` }} />
          <div className="bg-violet-300 transition-all" style={{ width: `${100 - invPct}%` }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-indigo-50 p-3">
            <span className="size-3 rounded-full bg-indigo-500" />
            <div>
              <div className="text-xs text-muted-foreground">Investors group (50%)</div>
              <div className={cn("font-semibold", plTone(s.investorPool))}>{bdt(s.investorPool)}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-violet-50 p-3">
            <span className="size-3 rounded-full bg-violet-300" />
            <div>
              <div className="text-xs text-muted-foreground">Business / Admin (50%)</div>
              <div className={cn("font-semibold", plTone(s.businessShare))}>{bdt(s.businessShare)}</div>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Member share = (member units ÷ total units) × investors group amount. Amounts in BDT, rounded to 2 decimals (half-up); the last paisa is allocated so shares add up exactly.
        </p>
      </Panel>
    </div>
  );
}

/* ---------------- Members ---------------- */
function UnitsEditor({ id, m, done, reload }: { id: string; m: any; done: () => void; reload: () => void }) {
  type V = z.infer<typeof unitsForm>;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(unitsForm), defaultValues: { units: String(m.unitCount) } });
  async function onSubmit(v: V) {
    try {
      await api(`/api/batches/${id}/members/${m.userId}`, { method: "PATCH", body: { unitCount: Number(v.units) } });
      toast.success("Units updated");
      done();
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex items-start justify-end gap-2">
      <div className="w-24 text-left">
        <Input inputMode="numeric" className="h-9" aria-invalid={!!errors.units} {...register("units")} />
        {errors.units && <p className="mt-1 text-xs font-medium text-destructive">{errors.units.message}</p>}
      </div>
      <Button type="submit" size="icon" disabled={isSubmitting}><Check /></Button>
      <Button type="button" size="icon" variant="outline" onClick={done}><X /></Button>
    </form>
  );
}

function MembersTab({ id, data, admin, active, reload }: any) {
  const { members, summary } = data;
  const [all, setAll] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  type V = z.infer<typeof addMemberForm>;
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(addMemberForm), defaultValues: { userId: "", units: "" } });

  useEffect(() => {
    if (admin) api("/api/members").then(setAll);
  }, [admin]);
  const available = all.filter((u) => !members.some((m: any) => m.userId === u.id));
  const u = watch("units");

  async function onAdd(v: V) {
    try {
      await api(`/api/batches/${id}/members`, { body: { userId: v.userId, unitCount: Number(v.units) } });
      toast.success("Member added");
      reset();
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function remove(m: any) {
    if (!confirm(`Remove ${m.name} from this batch?`)) return;
    try {
      await api(`/api/batches/${id}/members/${m.userId}`, { method: "DELETE" });
      toast.success("Member removed");
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      {admin && active && (
        <Panel title="Add member" description={`1 unit = ${bdt(UNIT_PAISA)}`}>
          <form onSubmit={handleSubmit(onAdd)} noValidate className="flex flex-wrap items-start gap-3">
            <Field label="Member" error={errors.userId?.message} className="min-w-56 flex-1">
              <select className={selectCls} aria-invalid={!!errors.userId} {...register("userId")}>
                <option value="">Select member…</option>
                {available.map((x) => (
                  <option key={x.id} value={x.id}>{x.name} ({x.email})</option>
                ))}
              </select>
            </Field>
            <Field label="Units" error={errors.units?.message} hint={/^[1-9]\d*$/.test(u) ? bdt(Number(u) * UNIT_PAISA) : undefined} className="w-40">
              <Input inputMode="numeric" placeholder="e.g. 10" aria-invalid={!!errors.units} {...register("units")} />
            </Field>
            <div className="pt-[26px]"><SubmitButton loading={isSubmitting}>Add member</SubmitButton></div>
          </form>
        </Panel>
      )}
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Member</TableHead>
              <TableHead className="text-right">Units</TableHead>
              <TableHead className="text-right">Contribution</TableHead>
              <TableHead className="text-right">Share of investor P/L</TableHead>
              {admin && active && <TableHead className="pr-5" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m: any) => {
              const pct = summary.totalUnits ? (m.unitCount / summary.totalUnits) * 100 : 0;
              return (
                <TableRow key={m.userId}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} />
                      <div>
                        <div className="font-medium">{m.name}</div>
                        {m.email && <div className="text-xs text-muted-foreground">{m.email}</div>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {editing === m.userId ? (
                      <UnitsEditor id={id} m={m} done={() => setEditing(null)} reload={reload} />
                    ) : (
                      <div>
                        <div className="font-medium">{m.unitCount}</div>
                        <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[11px] text-muted-foreground">{pct.toFixed(1)}%</div>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{bdt(m.contributionAmount)}</TableCell>
                  <TableCell className={cn("text-right font-medium", plTone(m.share))}>{bdt(m.share)}</TableCell>
                  {admin && active && (
                    <TableCell className="pr-5 text-right">
                      {editing !== m.userId && (
                        <div className="flex justify-end gap-1">
                          <Button type="button" size="icon" variant="ghost" title="Edit units" onClick={() => setEditing(m.userId)}><Pencil /></Button>
                          <Button type="button" size="icon" variant="ghost" title="Remove" onClick={() => remove(m)}><Trash2 className="text-rose-600" /></Button>
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            {members.length === 0 && (
              <TableRow><TableCell colSpan={5}><EmptyState icon={Users} title="No members in this batch yet" /></TableCell></TableRow>
            )}
            {members.length > 0 && (
              <TableRow className="bg-muted/40 font-semibold">
                <TableCell className="pl-5">Total</TableCell>
                <TableCell className="text-right">{summary.totalUnits}</TableCell>
                <TableCell className="text-right">{bdt(summary.totalContribution)}</TableCell>
                <TableCell className="text-right">{bdt(summary.investorPool)}</TableCell>
                {admin && active && <TableCell className="pr-5" />}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableShell>
    </div>
  );
}

/* ---------------- shared paging ---------------- */
function usePaged(url: string, v: number) {
  const [page, setPage] = useState(1);
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [res, setRes] = useState<any>({ items: [], total: 0, pageSize: 10 });
  useEffect(() => {
    const sep = url.includes("?") ? "&" : "?";
    api(`${url}${sep}page=${page}&sort=${dir}`).then(setRes);
  }, [url, page, dir, v]);
  return { res, page, setPage, dir, toggle: () => { setDir(dir === "desc" ? "asc" : "desc"); setPage(1); } };
}

/* ---------------- Purchases ---------------- */
function PurchasesTab({ id, admin, active, reload, v }: any) {
  const { res, page, setPage, dir, toggle } = usePaged(`/api/batches/${id}/purchases`, v);
  const [editing, setEditing] = useState<string | null>(null);
  type V = z.infer<typeof purchaseForm>;
  const empty: V = { purchaseDate: today(), itemName: "", unitPrice: "", quantity: "" };
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(purchaseForm), defaultValues: empty });

  const [price, qty] = watch(["unitPrice", "quantity"]);
  const preview = useMemo(() => {
    const p = toPaisa(price), q = Number(qty);
    if (p === null || !(q > 0) || !Number.isInteger(q)) return null;
    const amount = p * q, c = commissionOf(amount);
    return { amount, c, total: amount + c };
  }, [price, qty]);

  async function onSubmit(vals: V) {
    try {
      const body = { ...vals, quantity: Number(vals.quantity) };
      if (editing) await api(`/api/purchases/${editing}`, { method: "PATCH", body });
      else await api(`/api/batches/${id}/purchases`, { body });
      toast.success(editing ? "Purchase corrected" : "Purchase recorded");
      setEditing(null);
      reset(empty);
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      {admin && active && (
        <Panel title={editing ? "Correct purchase" : "Record a purchase"} description="Commission (0.45%) and total cost are calculated automatically.">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-4">
            <Field label="Date" error={errors.purchaseDate?.message}><Input type="date" aria-invalid={!!errors.purchaseDate} {...register("purchaseDate")} /></Field>
            <Field label="Item name" error={errors.itemName?.message}><Input placeholder="e.g. Rice" aria-invalid={!!errors.itemName} {...register("itemName")} /></Field>
            <Field label="Unit price (BDT)" error={errors.unitPrice?.message}><Input inputMode="decimal" placeholder="1000.00" aria-invalid={!!errors.unitPrice} {...register("unitPrice")} /></Field>
            <Field label="Quantity" error={errors.quantity?.message}><Input inputMode="numeric" placeholder="100" aria-invalid={!!errors.quantity} {...register("quantity")} /></Field>
            {preview && (
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-accent p-3 text-sm sm:col-span-4">
                <div><div className="text-xs text-muted-foreground">Amount</div><b>{bdt(preview.amount)}</b></div>
                <div><div className="text-xs text-muted-foreground">Commission 0.45%</div><b>{bdt(preview.c)}</b></div>
                <div><div className="text-xs text-muted-foreground">Total cost</div><b>{bdt(preview.total)}</b></div>
              </div>
            )}
            <div className="flex gap-2 sm:col-span-4">
              <SubmitButton loading={isSubmitting}>{editing ? "Save correction" : "Save purchase"}</SubmitButton>
              {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); reset(empty); }}>Cancel</Button>}
            </div>
          </form>
        </Panel>
      )}
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Date</TableHead><TableHead>Item</TableHead>
              <TableHead className="text-right">Unit price</TableHead><TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Commission</TableHead>
              <TableHead className="text-right">Total cost</TableHead><TableHead>Status</TableHead>
              {admin && active && <TableHead className="pr-5" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {res.items.map((p: any) => (
              <TableRow key={p.id}>
                <TableCell className="whitespace-nowrap pl-5">{fmtDate(p.purchaseDate)}</TableCell>
                <TableCell className="font-medium">{p.itemName}</TableCell>
                <TableCell className="text-right">{bdt(p.unitPrice)}</TableCell>
                <TableCell className="text-right">{p.quantity}</TableCell>
                <TableCell className="text-right">{bdt(p.purchaseAmount)}</TableCell>
                <TableCell className="text-right">{bdt(p.commissionAmount)}</TableCell>
                <TableCell className="text-right font-medium">{bdt(p.totalCost)}</TableCell>
                <TableCell><StatusBadge status={p.sold ? "sold" : "in stock"} /></TableCell>
                {admin && active && (
                  <TableCell className="pr-5">
                    <Button type="button" size="icon" variant="ghost" title="Edit" onClick={() => {
                      setEditing(p.id);
                      reset({ purchaseDate: fmtDate(p.purchaseDate), itemName: p.itemName, unitPrice: paisaToInput(p.unitPrice), quantity: String(p.quantity) });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}><Pencil /></Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {res.items.length === 0 && <TableRow><TableCell colSpan={9}><EmptyState icon={ShoppingCart} title="No purchases yet" /></TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableShell>
      <Pager page={page} pageSize={res.pageSize} total={res.total} onPage={setPage} sortDir={dir} onSort={toggle} />
    </div>
  );
}

/* ---------------- Sales ---------------- */
function SalesTab({ id, admin, active, reload, v }: any) {
  const { res, page, setPage, dir, toggle } = usePaged(`/api/batches/${id}/sales`, v);
  const [unsold, setUnsold] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  type V = z.infer<ReturnType<typeof saleForm>>;
  const empty: V = { purchaseId: "", sellingDate: today(), unitPrice: "" };
  const schema = useMemo(() => saleForm(!editing), [editing]);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    if (admin && active) api(`/api/batches/${id}/purchases?sold=0&pageSize=100`).then((r) => setUnsold(r.items));
  }, [id, admin, active, v]);

  const [pid, price] = watch(["purchaseId", "unitPrice"]);
  const chosen = unsold.find((p) => p.id === pid);
  const preview = useMemo(() => {
    const p = toPaisa(price);
    if (!chosen || p === null) return null;
    const amount = p * chosen.quantity, c = commissionOf(amount);
    return { amount, c, net: amount - c, profit: amount - c - chosen.totalCost };
  }, [chosen, price]);

  async function onSubmit(vals: V) {
    try {
      if (editing) await api(`/api/sales/${editing}`, { method: "PATCH", body: { sellingDate: vals.sellingDate, unitPrice: vals.unitPrice } });
      else await api(`/api/batches/${id}/sales`, { body: vals });
      toast.success(editing ? "Sale corrected" : "Sale recorded");
      setEditing(null);
      reset(empty);
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      {admin && active && (
        <Panel title={editing ? "Correct sale" : "Record a sale"} description="Full quantity only — the item and quantity come from the purchase.">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-4">
            {!editing && (
              <Field label="Unsold purchase" error={errors.purchaseId?.message} className="sm:col-span-2">
                <select className={selectCls} aria-invalid={!!errors.purchaseId} {...register("purchaseId")}>
                  <option value="">Select…</option>
                  {unsold.map((p) => <option key={p.id} value={p.id}>{p.itemName} — qty {p.quantity} — cost {bdt(p.totalCost)}</option>)}
                </select>
              </Field>
            )}
            <Field label="Sale date" error={errors.sellingDate?.message}><Input type="date" aria-invalid={!!errors.sellingDate} {...register("sellingDate")} /></Field>
            <Field label="Selling unit price (BDT)" error={errors.unitPrice?.message}><Input inputMode="decimal" placeholder="1200.00" aria-invalid={!!errors.unitPrice} {...register("unitPrice")} /></Field>
            {chosen && preview && (
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-accent p-3 text-sm sm:col-span-4 sm:grid-cols-4">
                <div><div className="text-xs text-muted-foreground">Quantity (full)</div><b>{chosen.quantity}</b></div>
                <div><div className="text-xs text-muted-foreground">Amount</div><b>{bdt(preview.amount)}</b></div>
                <div><div className="text-xs text-muted-foreground">Commission 0.45%</div><b>{bdt(preview.c)}</b></div>
                <div><div className="text-xs text-muted-foreground">Realized P/L</div><b className={plTone(preview.profit)}>{bdt(preview.profit)}</b></div>
              </div>
            )}
            <div className="flex gap-2 sm:col-span-4">
              <SubmitButton loading={isSubmitting}>{editing ? "Save correction" : "Record sale"}</SubmitButton>
              {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); reset(empty); }}>Cancel</Button>}
            </div>
          </form>
        </Panel>
      )}
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Sale date</TableHead><TableHead>Item</TableHead>
              <TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit price</TableHead>
              <TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Commission</TableHead>
              <TableHead className="text-right">Net revenue</TableHead><TableHead className="text-right">Realized P/L</TableHead>
              {admin && active && <TableHead className="pr-5" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {res.items.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell className="whitespace-nowrap pl-5">{fmtDate(s.sellingDate)}</TableCell>
                <TableCell><div className="font-medium">{s.itemName}</div><div className="text-xs text-muted-foreground">bought {fmtDate(s.purchaseDate)}</div></TableCell>
                <TableCell className="text-right">{s.quantity}</TableCell>
                <TableCell className="text-right">{bdt(s.unitPrice)}</TableCell>
                <TableCell className="text-right">{bdt(s.sellingAmount)}</TableCell>
                <TableCell className="text-right">{bdt(s.commissionAmount)}</TableCell>
                <TableCell className="text-right">{bdt(s.netRevenue)}</TableCell>
                <TableCell className={cn("text-right font-semibold", plTone(s.realizedProfit))}>{bdt(s.realizedProfit)}</TableCell>
                {admin && active && (
                  <TableCell className="pr-5">
                    <Button type="button" size="icon" variant="ghost" title="Edit" onClick={() => {
                      setEditing(s.id);
                      reset({ purchaseId: s.purchaseId, sellingDate: fmtDate(s.sellingDate), unitPrice: paisaToInput(s.unitPrice) });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}><Pencil /></Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {res.items.length === 0 && <TableRow><TableCell colSpan={9}><EmptyState icon={Tag} title="No sales yet" /></TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableShell>
      <Pager page={page} pageSize={res.pageSize} total={res.total} onPage={setPage} sortDir={dir} onSort={toggle} />
    </div>
  );
}

/* ---------------- Inventory ---------------- */
function InventoryTab({ id, summary, v }: any) {
  const { res, page, setPage, dir, toggle } = usePaged(`/api/batches/${id}/purchases?sold=0`, v);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Unsold items" value={summary.unsoldCount} icon={Boxes} />
        <Stat label="Unsold inventory cost" value={bdt(summary.unsoldInventoryCost)} sub="Excluded from realized profit/loss" icon={Receipt} tone="amber" />
      </div>
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow><TableHead className="pl-5">Purchased</TableHead><TableHead>Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit price</TableHead><TableHead className="pr-5 text-right">Total cost</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {res.items.map((p: any) => (
              <TableRow key={p.id}>
                <TableCell className="pl-5">{fmtDate(p.purchaseDate)}</TableCell><TableCell className="font-medium">{p.itemName}</TableCell>
                <TableCell className="text-right">{p.quantity}</TableCell><TableCell className="text-right">{bdt(p.unitPrice)}</TableCell>
                <TableCell className="pr-5 text-right font-medium">{bdt(p.totalCost)}</TableCell>
              </TableRow>
            ))}
            {res.items.length === 0 && <TableRow><TableCell colSpan={5}><EmptyState icon={Boxes} title="No unsold inventory" text="Everything purchased has been sold." /></TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableShell>
      <Pager page={page} pageSize={res.pageSize} total={res.total} onPage={setPage} sortDir={dir} onSort={toggle} />
    </div>
  );
}
