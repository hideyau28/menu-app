import { describe, expect, it } from "vitest";
import { computeBalances, computeSettlements } from "../settlement";

const ids = ["A", "B", "C"];
const members = ids.map((id) => ({ id, name: `Member ${id}` }));

function transfer(fromId: string, toId: string, amount: number) {
  return { from: `Member ${fromId}`, to: `Member ${toId}`, fromId, toId, amount };
}

describe("settlement characterization", () => {
  it("splits 300 equally and settles B before C", () => {
    const balances = computeBalances(members, [
      { payerId: "A", amountHKD: 300, participants: ids },
    ]);
    expect(balances).toEqual({ A: 200, B: -100, C: -100 });
    expect(computeSettlements(members, balances)).toEqual([
      transfer("B", "A", 100),
      transfer("C", "A", 100),
    ]);
  });

  it("debits custom amounts including the payer's share", () => {
    const balances = computeBalances(members.slice(0, 2), [{
      payerId: "A",
      amountHKD: 100,
      participants: [{ id: "A", customAmount: 60 }, { id: "B", customAmount: 40 }],
    }]);
    expect(balances).toEqual({ A: 40, B: -40 });
  });

  it("nets two payers before matching the largest creditor first", () => {
    const balances = computeBalances(members, [
      { payerId: "A", amountHKD: 120, participants: ids },
      { payerId: "B", amountHKD: 180, participants: ids },
    ]);
    expect(balances).toEqual({ A: 20, B: 80, C: -100 });
    expect(computeSettlements(members, balances)).toEqual([
      transfer("C", "B", 80),
      transfer("C", "A", 20),
    ]);
  });

  it("keeps floating-point residues after three equal payments", () => {
    const balances = computeBalances(members, ids.map((payerId) => ({
      payerId, amountHKD: 100, participants: ids,
    })));
    const expected = { A: -1.4210854715202004e-14, B: -1.4210854715202004e-14, C: -7.105427357601002e-15 };
    expect(balances).toEqual(expected);
    for (const [id, value] of Object.entries(expected)) {
      expect(balances[id]).toBeCloseTo(value, 16);
    }
    expect(computeSettlements(members, balances)).toEqual([]);
  });

  it("pays the exact remaining credit on the second unrounded third", () => {
    const balances = computeBalances(members, [
      { payerId: "A", amountHKD: 100, participants: ids },
    ]);
    expect(balances).toEqual({ A: 66.66666666666666, B: -33.333333333333336, C: -33.333333333333336 });
    expect(computeSettlements(members, balances)).toEqual([
      transfer("B", "A", 33.333333333333336),
      transfer("C", "A", 33.33333333333332),
    ]);
  });

  it("counts unknown participants in the divisor but skips their debit", () => {
    expect(computeBalances(members, [
      { payerId: "A", amountHKD: 90, participants: ["A", "B", "X"] },
    ])).toEqual({ A: 60, B: -30, C: 0 });
  });

  it("skips the entire expense for an unknown payer", () => {
    const balances = computeBalances(members, [
      { payerId: "X", amountHKD: 90, participants: ids },
    ]);
    expect(balances).toEqual({ A: 0, B: 0, C: 0 });
    expect(balances).not.toHaveProperty("X");
    expect(computeSettlements(members, balances)).toEqual([]);
    expect(computeSettlements(members, { ...balances, X: 90 })).toEqual([]);
  });

  it("sorts both sides descending and preserves balance insertion order for ties", () => {
    const group = [...ids, "D", "E", "F"].map((id) => ({ id, name: `Member ${id}` }));
    const balances = { C: -20, F: 20, B: -20, E: 20, A: -50, D: 50 };
    expect(computeSettlements(group, balances)).toEqual([
      transfer("A", "D", 50),
      transfer("C", "F", 20),
      transfer("B", "E", 20),
    ]);
  });

  it("excludes balances exactly at either cent threshold", () => {
    expect(computeSettlements(members, { A: -0.01, B: 0.02, C: -0.01 })).toEqual([]);
    expect(computeSettlements(members, { A: 0.01, B: -0.02, C: 0.01 })).toEqual([]);
  });
});

describe("repayment ledger", () => {
  const pair = members.slice(0, 2);
  const bill = { payerId: "A", participants: ["A", "B"], amountHKD: 100 };
  const payment = { category: "settlement", payerId: "B", participants: ["A"], amountHKD: 50 };

  it("clears the debt with a full payment", () => {
    expect(computeSettlements(pair, computeBalances(pair, [bill]))).toEqual([transfer("B", "A", 50)]);
    const balances = computeBalances(pair, [bill, payment]);
    expect(balances).toEqual({ A: 0, B: 0 });
    expect(computeSettlements(pair, balances)).toEqual([]);
  });

  it("leaves 30 after a partial payment", () => {
    const balances = computeBalances(pair, [bill, { ...payment, amountHKD: 20 }]);
    expect(computeSettlements(pair, balances)).toEqual([transfer("B", "A", 30)]);
  });
});
