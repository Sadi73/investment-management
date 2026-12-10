import { ReactNode } from "react";
import { BarChart3, Layers, ShieldCheck, TrendingUp } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-2">
      <div className="brand-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="relative flex items-center gap-2.5 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
            <TrendingUp className="size-5" />
          </span>
          Batch Invest
        </div>
        <div className="relative space-y-8">
          <div>
            <h2 className="text-4xl font-bold leading-tight tracking-tight">
              Monthly investment batches,
              <br />
              managed with clarity.
            </h2>
            <p className="mt-3 max-w-md text-white/75">
              Track contributions, purchases, sales and profit sharing for every batch — all in one place.
            </p>
          </div>
          <ul className="space-y-4 text-sm">
            {[
              [Layers, "Batch-based accounting", "Every transaction stays with its originating batch."],
              [BarChart3, "Transparent results", "Realized profit/loss with automatic 0.45% commissions."],
              [ShieldCheck, "Invitation-only access", "Members only see the batches they belong to."],
            ].map(([Icon, t, d]: any) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">{t}</span>
                  <span className="text-white/70">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative text-xs text-white/60">© {new Date().getFullYear()} Batch Invest</div>
      </div>

      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-lg font-semibold lg:hidden">
            <span className="brand-gradient flex size-9 items-center justify-center rounded-xl text-white">
              <TrendingUp className="size-5" />
            </span>
            Batch Invest
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
