import { formatMoney } from "@/lib/utils";

type Props = { batch: { name: string; type: string; status: string; startDate: string; unitAmount: number | null } };

export function BatchHeader({ batch }: Props) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{batch.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground capitalize">
        {batch.type} batch · started {batch.startDate} · {batch.status}
        {batch.type === "fund" && batch.unitAmount ? ` · ${formatMoney(batch.unitAmount)} per unit` : ""}
      </p>
    </div>
  );
}
