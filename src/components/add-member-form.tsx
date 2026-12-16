"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { useCloseModal } from "@/components/modal";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { batchMemberSchema, type BatchMemberInput } from "@/lib/validations/batch";
import { addBatchMember } from "@/actions/batches";

type Props = { batchId: string; isFund: boolean; options: { id: string; label: string }[] };

export function AddMemberForm({ batchId, isFund, options }: Props) {
  const closeModal = useCloseModal();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<BatchMemberInput>({
    resolver: zodResolver(batchMemberSchema),
    defaultValues: { userId: "", units: 1 },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await addBatchMember(batchId, values);
      if ("error" in result) return setError("root", { message: result.error });
      closeModal();
    });
  });

  const error = errors.userId?.message ?? errors.units?.message ?? errors.root?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="member">Member</Label>
        <SelectField id="member" aria-invalid={!!errors.userId} {...register("userId")}>
          <option value="">Choose a member…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </SelectField>
        {options.length === 0 && <p className="text-xs text-muted-foreground">No more members available. Invite people from the Members page.</p>}
      </div>
      {isFund && (
        <div className="space-y-1.5">
          <Label htmlFor="units">Units</Label>
          <Input id="units" type="number" min={1} step={1} className="h-10 bg-card px-3 shadow-xs" {...register("units", { valueAsNumber: true })} />
        </div>
      )}
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      <Button type="submit" disabled={isPending} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        Add member
      </Button>
    </form>
  );
}
