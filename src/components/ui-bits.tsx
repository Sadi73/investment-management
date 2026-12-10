"use client";
import { ReactNode } from "react";
import { cn } from "cn";
import { ChevronLeft, ChevronRight, ArrowDownUp, Loader2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/money";

export const bdt = formatBDT;

type Tone = "pos" | "neg" | "brand" | "amber" | undefined;
export const tone = (n: number): Tone => (n > 0 ? "pos" : n < 0 ? "neg" : undefined);

const toneText: Record<string, string> = {
  pos: "text-emerald-600",
  neg: "text-rose-600",
  brand: "text-primary",
  amber: "text-amber-600",
};
const toneIcon: Record<string, string> = {
  pos: "bg-emerald-100 text-emerald-600",
  neg: "bg-rose-100 text-rose-600",
  brand: "bg-indigo-100 text-indigo-600",
  amber: "bg-amber-100 text-amber-600",
};

export function Stat({
  label,
  value,
  sub,
  icon: Icon,
  tone: t,
  iconTone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  iconTone?: Tone;
}) {
  const it = iconTone ?? t ?? "brand";
  return (
    <div className="soft-shadow flex items-start justify-between gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className={cn("mt-1.5 truncate text-xl font-semibold tracking-tight", t && toneText[t])}>{value}</div>
        {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
      </div>
      {Icon && (
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", toneIcon[it])}>
          <Icon className="size-5" />
        </div>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
  className,
  action,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={cn("soft-shadow overflow-hidden rounded-2xl bg-card ring-1 ring-border", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold">{title}</h2>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Wrapper that gives tables the rounded, scrollable look. */
export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="soft-shadow overflow-x-auto rounded-2xl bg-card ring-1 ring-border [&_th]:h-11 [&_th]:bg-muted/60 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted-foreground [&_td]:py-3">
      {children}
    </div>
  );
}

export function ErrorMsg({ msg }: { msg: string }) {
  return msg ? (
    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{msg}</p>
  ) : null;
}

export function SubmitButton({
  loading,
  children,
  className,
  size,
}: {
  loading?: boolean;
  children: ReactNode;
  className?: string;
  size?: "default" | "sm" | "lg";
}) {
  return (
    <Button type="submit" size={size} disabled={loading} className={className}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-semibold text-white",
        className,
      )}
    >
      {initials || "?"}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700",
    completed: "bg-slate-200 text-slate-700",
    pending: "bg-amber-100 text-amber-700",
    accepted: "bg-emerald-100 text-emerald-700",
    expired: "bg-slate-200 text-slate-600",
    sold: "bg-slate-200 text-slate-700",
    "in stock": "bg-indigo-100 text-indigo-700",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", map[status] ?? "bg-muted")}>
      {status}
    </span>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  onPage,
  sortDir,
  onSort,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
  sortDir: "asc" | "desc";
  onSort: () => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
      <Button type="button" variant="outline" size="sm" onClick={onSort}>
        <ArrowDownUp /> {sortDir === "desc" ? "Newest first" : "Oldest first"}
      </Button>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">
          {total} record{total === 1 ? "" : "s"} · page {page} of {pages}
        </span>
        <Button type="button" variant="outline" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft />
        </Button>
        <Button type="button" variant="outline" size="icon" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <div className="font-medium">{title}</div>
      {text && <div className="max-w-sm text-sm text-muted-foreground">{text}</div>}
    </div>
  );
}

export const selectCls =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";
