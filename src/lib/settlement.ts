export const SETTLED_TOLERANCE = 0.01;

export function isSettledBalance(balance: number) {
  return Math.abs(balance) <= SETTLED_TOLERANCE;
}

type ExpenseLike = {
  payerId: string;
  amountHKD: number;
  participants: Array<string | { id: string; customAmount?: number }>;
};

export function computeBalances(
  members: ReadonlyArray<{ id: string }>,
  expenses: ReadonlyArray<ExpenseLike>,
): Record<string, number> {
  const bal: Record<string, number> = {};
  members.forEach((m) => (bal[m.id] = 0));

  expenses.forEach((e) => {
    if (bal[e.payerId] === undefined) return;

    // Payer adds full amount
    bal[e.payerId] += e.amountHKD;

    // Participants subtract their share
    e.participants.forEach((participant) => {
      const memberId = typeof participant === 'string' ? participant : participant.id;

      if (bal[memberId] !== undefined) {
        // Check if custom split exists
        const customAmount = typeof participant === 'object' ? participant.customAmount : undefined;
        const share = customAmount !== undefined
          ? customAmount
          : e.amountHKD / e.participants.length;

        bal[memberId] -= share;
      }
    });
  });

  return bal;
}

export function computeSettlements(
  members: ReadonlyArray<{ id: string; name: string }>,
  balances: Record<string, number>,
): Array<{ from: string; to: string; fromId: string; toId: string; amount: number }> {
  // 建立債務人和債權人列表
  const debtors: Array<{ id: string; name: string; amount: number }> = [];
  const creditors: Array<{ id: string; name: string; amount: number }> = [];

  Object.entries(balances).forEach(([id, balance]) => {
    const member = members.find((m) => m.id === id);
    if (!member) return;

    if (balance < -SETTLED_TOLERANCE) {
      // 欠錢者 (negative balance)
      debtors.push({ id, name: member.name, amount: Math.abs(balance) });
    } else if (balance > SETTLED_TOLERANCE) {
      // 借錢者 (positive balance)
      creditors.push({ id, name: member.name, amount: balance });
    }
  });

  // 按金額排序（由大到小）
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  // 生成還款建議
  const transactions: Array<{ from: string; to: string; fromId: string; toId: string; amount: number }> = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const payment = Math.min(debtor.amount, creditor.amount);

    transactions.push({
      from: debtor.name,
      to: creditor.name,
      fromId: debtor.id,
      toId: creditor.id,
      amount: payment,
    });

    debtor.amount -= payment;
    creditor.amount -= payment;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return transactions;
}
