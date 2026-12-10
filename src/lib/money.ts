// All money is stored as integer paisa (1 BDT = 100 paisa) to avoid floating point errors.
export const UNIT_PAISA = 5000 * 100; // BDT 5,000 per investment unit
export const COMMISSION_RATE = 0.0045; // fixed 0.45% (MVP)
const COMMISSION_BPS_X100 = 45; // 0.45% = 45 / 10000

/** Parse a BDT decimal string/number ("1234.56") into integer paisa. Returns null if invalid. */
export function toPaisa(value: string | number): number | null {
  const s = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number((frac + "00").slice(0, 2));
}

/** amount * 0.45%, rounded half-up to the nearest paisa. */
export function commissionOf(amountPaisa: number): number {
  return Math.floor((amountPaisa * COMMISSION_BPS_X100 + 5000) / 10000);
}

/** Round half away from zero for halves of a value: n/2. */
export function halfAwayFromZero(n: number): number {
  const sign = n < 0 ? -1 : 1;
  return sign * Math.floor((Math.abs(n) + 1) / 2);
}

export function formatBDT(paisa: number): string {
  const neg = paisa < 0;
  const abs = Math.abs(paisa);
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `${neg ? "-" : ""}BDT ${whole}.${frac}`;
}

/** paisa -> plain decimal string for input fields ("1234.50"). */
export function paisaToInput(paisa: number): string {
  return (paisa / 100).toFixed(2);
}
