"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCloseModal } from "@/components/modal";
import { formatMoney } from "@/lib/utils";
import { tradeSchema, type TradeInput } from "@/lib/validations/batch";
import { recordTrade, updateTrade } from "@/actions/batches";

const inputClass = "h-10 bg-card px-3 shadow-xs";
const today = () => new Date().toISOString().slice(0, 10);

type Props = {
  kind: "buy" | "sell";
  batchId: string;
  /** Sell only: the purchases that still have shares left. */
  lots?: { id: string; label: string }[];
  /** Buy only: edit this purchase instead of recording a new one. */
  edit?: { id: string; stock: string; quantity: number; price: number; chargeType: "percent" | "fixed"; chargeValue: number; date: string; note: string };
};

/** One form for buying and selling a stock. */
export function TradeForm({ kind, batchId, lots = [], edit }: Props) {
  const closeModal = useCloseModal();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<TradeInput>({
    resolver: zodResolver(tradeSchema),
    defaultValues: edit
      ? { type: kind, stock: edit.stock, lotId: "", quantity: edit.quantity, price: edit.price, chargeType: edit.chargeType, chargeValue: edit.chargeValue, date: edit.date, note: edit.note }
      : { type: kind, stock: "", lotId: "", quantity: undefined, price: undefined, chargeType: "percent", chargeValue: 0, date: today(), note: "" },
  });

  // Live preview of the charge in taka.
  const [quantity, price, chargeType, chargeValue] = useWatch({ control, name: ["quantity", "price", "chargeType", "chargeValue"] });
  const value = Number(chargeValue) || 0;
  const chargeTaka = chargeType === "fixed" ? value : Math.round((Number(quantity) || 0) * (Number(price) || 0) * value) / 100;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await (edit ? updateTrade(batchId, edit.id, values) : recordTrade(batchId, values));
      if ("error" in result) return setError("root", { message: result.error });
      if (!edit) reset();
      closeModal();
    });
  });

  const error =
    errors.stock?.message ?? errors.lotId?.message ?? errors.quantity?.message ?? errors.price?.message ?? errors.chargeValue?.message ?? errors.date?.message ?? errors.note?.message ?? errors.root?.message;
  const id = (name: string) => `${edit ? "edit" : kind}-${name}${edit ? `-${edit.id}` : ""}`;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <input type="hidden" {...register("type")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={id("stock")}>{kind === "buy" ? "Stock" : "Sell from"}</Label>
          {kind === "buy" ? (
            <Input id={id("stock")} autoComplete="off" placeholder="e.g. GP" className={inputClass} aria-invalid={!!errors.stock} {...register("stock")} />
          ) : (
            <SelectField id={id("stock")} aria-invalid={!!errors.lotId} {...register("lotId")}>
              <option value="">Choose a purchase…</option>
              {lots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.label}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("date")}>Date</Label>
          <Input id={id("date")} type="date" className={inputClass} aria-invalid={!!errors.date} {...register("date")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("quantity")}>Quantity</Label>
          <Input id={id("quantity")} type="number" step="1" inputMode="numeric" className={inputClass} aria-invalid={!!errors.quantity} {...register("quantity", { valueAsNumber: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("price")}>Price per share</Label>
          <Input id={id("price")} type="number" step="any" inputMode="decimal" className={inputClass} aria-invalid={!!errors.price} {...register("price", { valueAsNumber: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("charge")}>Commission (optional)</Label>
          <div className="flex gap-4 text-sm">
            {(["percent", "fixed"] as const).map((option) => (
              <label key={option} className="flex cursor-pointer items-center gap-1.5">
                <input type="radio" value={option} className="accent-primary" {...register("chargeType")} />
                {option === "percent" ? "Percentage" : "Fixed"}
              </label>
            ))}
          </div>
          <Input
            id={id("charge")}
            type="number"
            step="any"
            inputMode="decimal"
            placeholder={chargeType === "fixed" ? "e.g. 50 (taka)" : "e.g. 0.45 (%)"}
            className={inputClass}
            aria-invalid={!!errors.chargeValue}
            {...register("chargeValue", { setValueAs: (v) => (v === "" || v == null ? 0 : Number(v)) })}
          />
          {chargeTaka > 0 && <p className="text-xs text-muted-foreground">Commission: {formatMoney(chargeTaka)}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("note")}>Note (optional)</Label>
          <Input id={id("note")} className={inputClass} {...register("note")} />
        </div>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      {kind === "sell" && lots.length === 0 && <p className="text-xs text-muted-foreground">No stocks on hand to sell.</p>}
      <Button type="submit" disabled={isPending || (kind === "sell" && lots.length === 0)} className="h-10 cursor-pointer px-4">
        {isPending && <Loader2 className="animate-spin" />}
        {edit ? "Save changes" : kind === "buy" ? "Save buy" : "Save sell"}
      </Button>
    </form>
  );
}
