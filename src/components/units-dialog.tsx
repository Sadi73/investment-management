"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Loader2, Pencil, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/utils";
import { updateMemberUnits } from "@/actions/batches";

type Props = { batchId: string; userId: string; name: string; units: number; unitAmount: number; contributed: number };

/** Admin: change how many units a fund member holds. Shows the effect and needs an explicit Save. */
export function UnitsDialog({ batchId, userId, name, units, unitAmount, contributed }: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(units));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const next = Number(value);
  const valid = Number.isInteger(next) && next >= 1 && next <= 1000;
  const totalDue = valid ? next * unitAmount : 0;

  const onOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setValue(String(units));
      setError("");
    }
  };

  const save = () => {
    setError("");
    startTransition(async () => {
      const result = await updateMemberUnits(batchId, userId, next);
      if ("error" in result) return setError(result.error);
      setOpen(false);
    });
  };

  return (
    <div className="flex items-center gap-2">
      <span className="tabular-nums">{units}</span>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Trigger render={<Button variant="ghost" size="icon-sm" aria-label={`Change units of ${name}`} className="cursor-pointer" />}>
          <Pencil />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border bg-card p-5 shadow-lg outline-none">
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-lg font-bold">Change units: {name}</Dialog.Title>
              <Dialog.Close aria-label="Close" render={<Button variant="ghost" size="icon" className="cursor-pointer" />}>
                <X />
              </Dialog.Close>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="units">Number of units (now {units})</Label>
              <Input id="units" type="number" min={1} step={1} value={value} onChange={(e) => setValue(e.target.value)} className="h-10 bg-card px-3 shadow-xs" />
            </div>

            {valid && (
              <dl className="space-y-1 rounded-lg bg-muted p-3 text-sm">
                <div className="flex justify-between"><dt>Total to pay</dt><dd>{formatMoney(totalDue)}</dd></div>
                <div className="flex justify-between"><dt>Already paid</dt><dd>{formatMoney(contributed)}</dd></div>
                <div className="flex justify-between font-medium"><dt>Still due</dt><dd>{formatMoney(Math.max(0, totalDue - contributed))}</dd></div>
              </dl>
            )}

            {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}

            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button variant="outline" className="h-10 cursor-pointer px-4" />}>Cancel</Dialog.Close>
              <Button type="button" disabled={isPending || !valid || next === units} onClick={save} className="h-10 cursor-pointer px-4">
                {isPending && <Loader2 className="animate-spin" />}
                Save
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
