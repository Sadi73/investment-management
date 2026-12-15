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
import { recordContribution, recordWithdrawal } from "@/actions/batches";

const inputClass = "h-10 bg-card px-3 shadow-xs";
const today = () => new Date().toISOString().slice(0, 10);

type Props = {
  kind: "deposit" | "withdrawal";
  batchId: string;
  /**
   * `due`: what a fund member still has to pay for their units (null in an individual batch: any amount).
   * `held`: what the member currently has in the batch (deposits minus withdrawals).
   */
  members: { userId: string; name: string; due: number | null; held: number }[];
  unitAmount: number | null;
};

const TEXT = {
  deposit: { title: "Record a deposit", save: "Save deposit", note: "e.g. December installment" },
  withdrawal: { title: "Record a withdrawal", save: "Save withdrawal", note: "e.g. Paid back to member" },
};

/** One form for money in (deposit) and money out (withdrawal). */
export function MoneyEntryForm({ kind, batchId, members, unitAmount }: Props) {
  const text = TEXT[kind];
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
      const result = await (kind === "deposit" ? recordContribution : recordWithdrawal)(batchId, values);
      if ("error" in result) return setError("root", { message: result.error });
      // reset() with no values also clears the inputs; { amount: undefined } would leave the number on screen.
      reset();
      // Keep the date for the next entry. In a fund the member's situation changed, so only an individual batch keeps the member.
      setValue("date", values.date);
      if (!unitAmount) setValue("userId", values.userId);
    });
  });

  const error = errors.userId?.message ?? errors.amount?.message ?? errors.date?.message ?? errors.note?.message ?? errors.root?.message;

  // Fund members who cannot take part: nothing due (deposit) or nothing held (withdrawal).
  const blocked = (m: Props["members"][number]) => (kind === "deposit" ? m.due === 0 : !!unitAmount && m.held <= 0);
  const hint = (m: Props["members"][number]) => {
    if (!unitAmount) return "";
    if (kind === "deposit") return m.due === 0 ? " (fully paid)" : ` (due ${formatMoney(m.due ?? 0)})`;
    return m.held <= 0 ? " (nothing to withdraw)" : ` (holds ${formatMoney(m.held)})`;
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">{text.title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-user`}>Member</Label>
          <SelectField
            id={`${kind}-user`}
            aria-invalid={!!errors.userId}
            {...register("userId", {
              onChange: (e) => {
                // Deposit in a fund: suggest what the member still owes.
                const member = members.find((m) => m.userId === e.target.value);
                if (kind === "deposit" && member?.due) setValue("amount", member.due);
              },
            })}
          >
            <option value="">Choose a member…</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId} disabled={blocked(m)}>
                {m.name}
                {hint(m)}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-amount`}>Amount</Label>
          <Input id={`${kind}-amount`} type="number" step="any" inputMode="decimal" className={inputClass} aria-invalid={!!errors.amount} {...register("amount", { valueAsNumber: true })} />
          {unitAmount && (
            <p className="text-xs text-muted-foreground">
              In multiples of {formatMoney(unitAmount)} (one unit).
              {kind === "withdrawal" && " Each unit withdrawn is removed from the member."}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-date`}>Date</Label>
          <Input id={`${kind}-date`} type="date" className={inputClass} aria-invalid={!!errors.date} {...register("date")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${kind}-note`}>Note (optional)</Label>
          <Input id={`${kind}-note`} placeholder={text.note} className={inputClass} {...register("note")} />
        </div>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      <Button type="submit" disabled={isPending || members.length === 0} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        {text.save}
      </Button>
      {members.length === 0 && <p className="text-xs text-muted-foreground">Add a member to the batch first.</p>}
    </form>
  );
}
