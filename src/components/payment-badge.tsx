import { cn } from "@/lib/utils";

const STYLES = {
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-800" },
  partial: { label: "Partly paid", className: "bg-amber-100 text-amber-800" },
  unpaid: { label: "Not paid", className: "bg-red-100 text-red-800" },
} as const;

/** A fund member's payment status. Renders nothing for an individual batch (no fixed amount). */
export function PaymentBadge({ payment }: { payment: keyof typeof STYLES | null }) {
  if (!payment) return null;
  const { label, className } = STYLES[payment];
  return <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)}>{label}</span>;
}
