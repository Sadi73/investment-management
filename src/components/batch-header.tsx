import { formatMoney } from "@/lib/utils";

type Props = {
  batch: { name: string; type: string; status: string; startDate: string; unitAmount: number | null };
  /** Shown beside the name, e.g. an edit button. */
  action?: React.ReactNode;
};

export function BatchHeader({ batch, action }: Props) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold">{batch.name}</h1>
        {action}
      </div>
      <p className="mt-1 text-sm text-muted-foreground capitalize">
        {batch.type} batch · started {batch.startDate} · {batch.status}
        {batch.type === "fund" && batch.unitAmount ? ` · ${formatMoney(batch.unitAmount)} per unit` : ""}
      </p>
    </div>
  );
}
