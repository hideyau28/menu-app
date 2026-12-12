type OriginalExpense = {
  originalCurrency: string | null;
  originalAmount: number | null;
  amountHKD: number;
};

export function getEditRate({ originalCurrency, originalAmount, amountHKD }: OriginalExpense) {
  if (!originalCurrency || originalCurrency === "HKD" || !originalAmount || originalAmount <= 0) {
    return null;
  }
  return { originalCurrency, originalAmount, amountHKD, rate: amountHKD / originalAmount };
}

export type EditRate = ReturnType<typeof getEditRate>;

export function resolveEditedAmountHKD({
  editRate, newCurrency, newAmount, currentRate,
}: {
  editRate: EditRate;
  newCurrency: string;
  newAmount: number;
  currentRate: number;
}) {
  if (newCurrency === "HKD") return newAmount;
  if (editRate && newCurrency === editRate.originalCurrency) {
    return Math.round(newAmount * 100) === Math.round(editRate.originalAmount * 100)
      ? editRate.amountHKD
      : newAmount * editRate.rate;
  }
  return newAmount * currentRate;
}
