"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Plus, X } from "lucide-react";
import { BatchForm } from "@/components/batch-form";
import { Button } from "@/components/ui/button";

export function NewBatchDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button className="h-9 cursor-pointer gap-1.5" />}>
        <Plus className="size-4" /> New batch
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-card p-5 shadow-lg outline-none">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-bold">New batch</Dialog.Title>
            <Dialog.Close aria-label="Close" render={<Button variant="ghost" size="icon" className="cursor-pointer" />}>
              <X />
            </Dialog.Close>
          </div>
          <BatchForm />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
