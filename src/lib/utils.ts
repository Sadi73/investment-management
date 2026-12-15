export { cn } from "cn"

/** Amounts are in taka, e.g. "৳ 50,000". */
export function formatMoney(value: number) {
  return `৳ ${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}
