import { isSettlementRecord } from "./settlement-records";

type RateRow = {
  date: string;
  category?: string | null;
  originalCurrency: string | null;
  originalAmount: number | null;
  amountHKD: number;
};
type TripRate = { date: string; rate: number };

// amountHKD is stored to the cent, so the implied rate of a small expense is imprecise
// (¥7 → HK$0.36 implies 0.0514 instead of 0.0521). On the latest date, use the expense
// with the largest original amount; on ties keep the first returned (newest created).
export function tripRateFor(expenses: readonly RateRow[], currency: string): TripRate | null {
  let best: (TripRate & { size: number }) | null = null;
  for (const row of expenses) {
    if (row.originalCurrency !== currency || isSettlementRecord(row) ||
        !row.originalAmount || row.originalAmount <= 0) continue;
    const rate = row.amountHKD / row.originalAmount;
    if (!Number.isFinite(rate) || rate <= 0) continue;
    const newer = !best || row.date > best.date;
    const sameDayLarger = best && row.date === best.date && row.originalAmount > best.size;
    if (newer || sameDayLarger) best = { rate, date: row.date, size: row.originalAmount };
  }
  return best && { date: best.date, rate: best.rate };
}

export function selectRate(session: string | undefined, trip: TripRate | null, device: string | undefined) {
  return session ?? trip?.rate.toString() ?? device ?? "";
}
