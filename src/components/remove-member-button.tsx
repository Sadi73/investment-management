"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Loader2, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { removeBatchMember } from "@/actions/batches";

/** Fund batch: take out a member who has not paid anything. Asks first, and shows why if refused. */
export function RemoveMemberButton({ batchId, userId, name }: { batchId: string; userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const onOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) setError("");
  };

  const remove = () => {
    setError("");
    startTransition(async () => {
      const result = await removeBatchMember(batchId, userId);
      if ("error" in result) return setError(result.error);
      setOpen(false);
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger render={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} className="cursor-pointer" />}>
        <Trash2 />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border bg-card p-5 text-left shadow-lg outline-none">
          <div className="space-y-1.5">
            <Dialog.Title className="text-lg font-bold">Remove member?</Dialog.Title>
            <Dialog.Description className="text-sm whitespace-normal text-muted-foreground">
              <span className="font-medium text-foreground">{name}</span> will be removed from this batch. Their account stays, so you can add them again later.
            </Dialog.Description>
          </div>
          {error && <p role="alert" className="text-xs font-medium whitespace-normal text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Dialog.Close render={<Button variant="outline" className="h-9 cursor-pointer" />}>Cancel</Dialog.Close>
            <Button type="button" variant="destructive" disabled={isPending} onClick={remove} className="h-9 cursor-pointer">
              {isPending && <Loader2 className="animate-spin" />}
              Remove
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
