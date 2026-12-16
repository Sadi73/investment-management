"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Plus, X } from "lucide-react";
import { createContext, useContext, useState } from "react";
import { Button } from "@/components/ui/button";

const CloseContext = createContext<() => void>(() => {});

/** Forms inside a <Modal> call this after saving to close it. Outside a modal it does nothing. */
export const useCloseModal = () => useContext(CloseContext);

type Props = { title: string; triggerLabel: string; variant?: "default" | "outline"; children: React.ReactNode };

/** A button that opens its children in a dialog. The content is unmounted on close, so forms start empty each time. */
export function Modal({ title, triggerLabel, variant = "default", children }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={<Button variant={variant} className="h-9 cursor-pointer gap-1.5" />}>
        <Plus className="size-4" /> {triggerLabel}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-card p-5 shadow-lg outline-none">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-bold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" render={<Button variant="ghost" size="icon" className="cursor-pointer" />}>
              <X />
            </Dialog.Close>
          </div>
          <CloseContext.Provider value={() => setOpen(false)}>{children}</CloseContext.Provider>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
