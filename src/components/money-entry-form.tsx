"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/utils";
import { contributionSchema, type ContributionInput } from "@/lib/validations/batch";
import { recordContribution } from "@/actions/batches";

const inputClass = "h-10 bg-card px-3 shadow-xs";
const today = () => new Date().toISOString().slice(0, 10);

type Props = {
  batchId: string;
  /** `due` is what a fund member still has to pay for their units; null in an individual batch (any amount). */
  members: { userId: string; name: string; due: number | null }[];
  unitAmount: number | null;
};

export function ContributionForm({ batchId, members, unitAmount }: Props) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ContributionInput>({
    resolver: zodResolver(contributionSchema),
    defaultValues: { userId: "", amount: undefined, date: today(), note: "" },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await recordContribution(batchId, values);
      if ("error" in result) return setError("root", { message: result.error });
      // reset() with no values also clears the inputs; { amount: undefined } would leave the number on screen.
      reset();
      // Keep the date for the next entry. In a fund the member may now be fully paid, so only an individual batch keeps the member.
      setValue("date", values.date);
      if (!unitAmount) setValue("userId", values.userId);
    });
  });

  const error = errors.userId?.message ?? errors.amount?.message ?? errors.date?.message ?? errors.note?.message ?? errors.root?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Record a deposit</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="c-user">Member</Label>
          <SelectField
            id="c-user"
            aria-invalid={!!errors.userId}
            {...register("userId", {
              onChange: (e) => {
                // For a fund, suggest what the member still owes.
                const member = members.find((m) => m.userId === e.target.value);
                if (member?.due) setValue("amount", member.due);
              },
            })}
          >
            <option value="">Choose a member…</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId} disabled={m.due === 0}>
                {m.name}
                {m.due === 0 ? " (fully paid)" : m.due ? ` (due ${formatMoney(m.due)})` : ""}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c-amount">Amount</Label>
          <Input id="c-amount" type="number" step="any" inputMode="decimal" className={inputClass} aria-invalid={!!errors.amount} {...register("amount", { valueAsNumber: true })} />
          {unitAmount && <p className="text-xs text-muted-foreground">In multiples of {formatMoney(unitAmount)} (one unit).</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c-date">Date</Label>
          <Input id="c-date" type="date" className={inputClass} aria-invalid={!!errors.date} {...register("date")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c-note">Note (optional)</Label>
          <Input id="c-note" placeholder="e.g. December installment" className={inputClass} {...register("note")} />
        </div>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      <Button type="submit" disabled={isPending || members.length === 0} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        Save deposit
      </Button>
      {members.length === 0 && <p className="text-xs text-muted-foreground">Add a member to the batch first.</p>}
    </form>
  );
}
