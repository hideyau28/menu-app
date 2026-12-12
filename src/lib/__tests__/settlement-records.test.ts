import { describe, expect, it } from "vitest";
import { summarizeSpending, excludeSettlements, isSettlementRecord } from "../settlement-records";

describe("settlement records", () => {
  it("only matches the reserved category", () => {
    expect(isSettlementRecord({ category: "settlement" })).toBe(true);
    for (const row of [{}, { category: null }, { category: "dining" }]) {
      expect(isSettlementRecord(row)).toBe(false);
    }
  });

  it("keeps spending in order without changing the ledger", () => {
    const rows = [{ category: null, id: 1 }, { category: "settlement", id: 2 }, { id: 3 }];
    expect(excludeSettlements(rows).map(row => row.id)).toEqual([1, 3]);
    expect(rows).toHaveLength(3);
  });
});

it("summarizes spending without repayments in totals, categories or member bars", () => {
  const summary = summarizeSpending([
    { category: "food", payerId: "A", amountHKD: 100, participants: ["A", "B"] },
    { category: "settlement", payerId: "B", amountHKD: 50, participants: ["A"] },
    { category: "food", payerId: "B", amountHKD: 25, participants: [{ id: "A", customAmount: 25 }] },
  ], [{ id: "A" }, { id: "B" }], [{ id: "food" }]);
  expect(summary).toMatchObject({
    total: 125, average: 62.5, count: 2,
    categoryTotals: [{ id: "food", percent: 100 }],
    byMember: {
      A: { totalPaid: 100, totalConsumed: 75, consumedPercent: 75 },
      B: { totalPaid: 25, totalConsumed: 50, paidPercent: 50 },
    },
  });
});
