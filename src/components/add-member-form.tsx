"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useCloseModal } from "@/components/modal";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { batchMemberSchema, type BatchMemberInput } from "@/lib/validations/batch";
import { addBatchMember } from "@/actions/batches";

type Props = { batchId: string; isFund: boolean; options: { id: string; label: string }[] };

/** A fund batch takes several members at once; an individual batch takes exactly one. */
export function AddMemberForm({ batchId, isFund, options }: Props) {
  const closeModal = useCloseModal();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<BatchMemberInput>({
    resolver: zodResolver(batchMemberSchema),
    defaultValues: { userIds: [], units: 1 },
  });

  const selected = useWatch({ control, name: "userIds" });
  const select = (ids: string[]) => setValue("userIds", ids, { shouldValidate: isSubmitted });
  const allSelected = options.length > 0 && selected.length === options.length;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await addBatchMember(batchId, values);
      if ("error" in result) return setError("root", { message: result.error });
      closeModal();
    });
  });

  const error = errors.userIds?.message ?? errors.units?.message ?? errors.root?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      {isFund ? (
        <fieldset className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-sm font-medium">Members ({selected.length} selected)</legend>
            {options.length > 1 && (
              <Button type="button" variant="ghost" size="sm" className="cursor-pointer" onClick={() => select(allSelected ? [] : options.map((o) => o.id))}>
                {allSelected ? "Clear all" : "Select all"}
              </Button>
            )}
          </div>
          {options.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-lg border p-1">
              {options.map((o) => (
                <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={selected.includes(o.id)}
                    onChange={(e) => select(e.target.checked ? [...selected, o.id] : selected.filter((id) => id !== o.id))}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="member">Member</Label>
          <SelectField id="member" aria-invalid={!!errors.userIds} value={selected[0] ?? ""} onChange={(e) => select(e.target.value ? [e.target.value] : [])}>
            <option value="">Choose a member…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </SelectField>
        </div>
      )}
      {options.length === 0 && <p className="text-xs text-muted-foreground">No more members available. Invite people from the Members page.</p>}
      {isFund && (
        <div className="space-y-1.5">
          <Label htmlFor="units">Units for each member</Label>
          <Input id="units" type="number" min={1} step={1} className="h-10 bg-card px-3 shadow-xs" {...register("units", { valueAsNumber: true })} />
        </div>
      )}
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      <Button type="submit" disabled={isPending || options.length === 0} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        {selected.length > 1 ? `Add ${selected.length} members` : "Add member"}
      </Button>
    </form>
  );
}
