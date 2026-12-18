"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useCloseModal } from "@/components/modal";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { batchSchema, type BatchInput } from "@/lib/validations/batch";
import { createBatch, updateBatch } from "@/actions/batches";
import type { BatchLocks } from "@/lib/batch-rules";

const inputClass = "h-10 bg-card px-3 shadow-xs";
const today = () => new Date().toISOString().slice(0, 10);

type Props = {
  /** Edit this batch instead of creating a new one. */
  edit?: { id: string; values: BatchInput; locks: BatchLocks };
};

export function BatchForm({ edit }: Props) {
  const router = useRouter();
  const closeModal = useCloseModal();
  const locks = edit?.locks;
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<BatchInput>({
    resolver: zodResolver(batchSchema),
    defaultValues: edit?.values ?? { name: "", type: "individual", unitAmount: null, startDate: today() },
  });
  const isFund = useWatch({ control, name: "type" }) === "fund";

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      if (edit) {
        const updated = await updateBatch(edit.id, values);
        if ("error" in updated) return setError("root", { message: updated.error });
        return closeModal();
      }
      const result = await createBatch(values);
      if ("error" in result) return setError("root", { message: result.error });
      router.push(`/batches/${result.id}`);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Batch name</Label>
        <Input id="name" placeholder="e.g. December 2026 fund" className={inputClass} aria-invalid={!!errors.name} {...register("name")} />
        {errors.name && <p className="text-xs font-medium text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="type">Type</Label>
        <SelectField id="type" {...register("type")} disabled={!!locks?.type}>
          <option value="individual">Individual (one person, deposits any time)</option>
          <option value="fund">Fund (several members, monthly units)</option>
        </SelectField>
        {locks?.type && <p className="text-xs text-muted-foreground">{locks.type}</p>}
      </div>

      {isFund && (
        <div className="space-y-1.5">
          <Label htmlFor="unitAmount">Amount of one unit (per month)</Label>
          <Input
            id="unitAmount"
            type="number"
            step="any"
            inputMode="decimal"
            placeholder="5000"
            className={inputClass}
            aria-invalid={!!errors.unitAmount}
            {...register("unitAmount", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })}
            disabled={!!locks?.unitAmount}
          />
          {locks?.unitAmount && <p className="text-xs text-muted-foreground">{locks.unitAmount}</p>}
          {errors.unitAmount && <p className="text-xs font-medium text-destructive">{errors.unitAmount.message}</p>}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="startDate">Start date</Label>
        <Input id="startDate" type="date" max={locks?.latestStart ?? undefined} className={inputClass} aria-invalid={!!errors.startDate} {...register("startDate")} />
        {errors.startDate && <p className="text-xs font-medium text-destructive">{errors.startDate.message}</p>}
      </div>

      {errors.root && <p role="alert" className="text-sm font-medium text-destructive">{errors.root.message}</p>}
      <Button type="submit" disabled={isPending} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        {edit ? "Save changes" : "Create batch"}
      </Button>
    </form>
  );
}
