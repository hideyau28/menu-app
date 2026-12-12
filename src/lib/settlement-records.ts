type Categorized = { category?: string | null };

export function isSettlementRecord(expense: Categorized) {
  return expense.category === "settlement";
}

export function excludeSettlements<T extends Categorized>(expenses: T[]): T[] {
  return expenses.filter(expense => !isSettlementRecord(expense));
}

type SpendingRow = Categorized & {
  payerId: string;
  amountHKD: number;
  participants: (string | { id: string; customAmount?: number })[];
};

export function summarizeSpending<C extends { id: string }>(
  expenses: SpendingRow[], members: { id: string }[], categories: C[],
) {
  const spending = excludeSettlements(expenses);
  const total = spending.reduce((sum, e) => sum + e.amountHKD, 0);
  const categoryTotals = categories.map(category => {
    const amount = spending.filter(e => e.category === category.id)
      .reduce((sum, e) => sum + e.amountHKD, 0);
    return { ...category, percent: total ? (amount / total) * 100 : 0 };
  }).filter(category => category.percent > 0);

  const byMember = Object.fromEntries(members.map(({ id }) => {
    const totalPaid = spending.filter(e => e.payerId === id)
      .reduce((sum, e) => sum + e.amountHKD, 0);
    const totalConsumed = spending.reduce((sum, e) => {
      const participant = e.participants.find(p => (typeof p === "string" ? p : p.id) === id);
      if (!participant) return sum;
      const custom = typeof participant === "object" ? participant.customAmount : undefined;
      return sum + (custom ?? e.amountHKD / e.participants.length);
    }, 0);
    const max = Math.max(totalPaid, totalConsumed, 1);
    return [id, {
      totalPaid, totalConsumed,
      paidPercent: (totalPaid / max) * 100,
      consumedPercent: (totalConsumed / max) * 100,
    }];
  }));

  return {
    total, count: spending.length, average: members.length ? total / members.length : 0,
    categoryTotals, byMember,
  };
}
