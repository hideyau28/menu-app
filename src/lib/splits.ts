type Splits = Record<string, string>;

export function toCents(x: number) {
  return Math.round(x * 100);
}

export function splitTotalCents(splits: Splits) {
  return Object.values(splits).reduce((sum, value) => sum + toCents(parseFloat(value) || 0), 0);
}

export function splitDifferenceCents(amountHKD: number, splits: Splits) {
  return toCents(amountHKD) - splitTotalCents(splits);
}

export function fillRemainder(amountHKD: number, splits: Splits, targetId: string): Splits | null {
  const remainder = splitDifferenceCents(amountHKD, { ...splits, [targetId]: "" });
  if (remainder <= 0) return null;
  return { ...splits, [targetId]: (remainder / 100).toFixed(2) };
}
