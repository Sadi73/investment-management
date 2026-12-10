/** Batch end = start + 3 months - 1 day (UTC), clamping month overflow (e.g. Nov 30 -> Feb 28). */
export function batchEnd(start: Date): Date {
  const y = start.getUTCFullYear();
  const m = start.getUTCMonth() + 3;
  const d = start.getUTCDate();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const plus3 = new Date(Date.UTC(y, m, Math.min(d, lastDay)));
  return new Date(plus3.getTime() - 24 * 60 * 60 * 1000);
}
