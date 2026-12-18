// What may still be changed on a batch. Shared by the edit form and the server action.

type Facts = {
  type: string;
  memberCount: number;
  /** yyyy-mm-dd of every deposit and withdrawal. */
  moneyDates: string[];
  /** yyyy-mm-dd of every trade. */
  tradeDates: string[];
};

export type BatchLocks = {
  /** Why the type cannot change, or null when it can. */
  type: string | null;
  /** Why the unit amount cannot change, or null when it can. */
  unitAmount: string | null;
  /** The start date may not be later than this (the first deposit, withdrawal or trade). */
  latestStart: string | null;
};

export function batchLocks({ type, memberCount, moneyDates, tradeDates }: Facts): BatchLocks {
  const hasRecords = moneyDates.length > 0 || tradeDates.length > 0;
  return {
    type: hasRecords
      ? "The type cannot change: this batch already has deposits, withdrawals or trades."
      : type === "fund" && memberCount > 1
        ? `The type cannot change: ${memberCount} members are assigned. Only one may remain for an individual batch.`
        : null,
    unitAmount: moneyDates.length > 0 ? "The unit amount cannot change: money has already been recorded." : null,
    latestStart: [...moneyDates, ...tradeDates].sort()[0] ?? null,
  };
}
