import { addExpenseSchema } from "../validation";
import { convertForeignSplits } from "../foreignSplits";
import { expect, it } from "vitest";
import { isSettledBalance } from "../settlement";
import { parseMoneyInput, normalizeSplits } from "../amountInput";
import { parseRepaymentAmount } from "../repayment";
import { updateExpenseSchema } from "../validation";

const id = "11111111-1111-4111-8111-111111111111";
it.each(["60abc", "1e3", "-1", "1.234", "20000001", " 60 ", "10000000.00"])("splitValue %s", value => {
  const result = addExpenseSchema.safeParse({
    code: "ABCD2345", title: "Food", category: "dining", date: "2026-12-12",
    payerId: id, participantIds: [id], amountHKD: parseFloat(value),
    customSplits: { [id]: value },
  });
  if (value === " 60 " || value === "10000000.00") expect(result.success).toBe(true);
  else expect(result.error?.issues.map(i => i.message)).toContain("分擔金額無效");
});

it("isSettledBalance includes both cent boundaries", () => {
  expect([-0.01001, -0.01, 0, 0.01, 0.01001].map(isSettledBalance))
    .toEqual([false, true, true, true, false]);
});


const other = "22222222-2222-4222-8222-222222222222";
const bill = {
  code: "ABCD2345", title: "Food", date: "2026-12-12", payerId: id,
  participantIds: [id, other], amountHKD: 2, expenseId: other,
};

it("rejects USD 1.001 at 7.8 on add and edit before it becomes HKD 7.81", () => {
  for (const schema of [addExpenseSchema, updateExpenseSchema]) {
    const usd = { ...bill, originalCurrency: "USD", originalAmount: 1.001, amountHKD: 1.001 * 7.8 };
    expect.soft(schema.safeParse(usd).error?.issues[0].message).toBe("金額最多兩個小數位");
    expect(schema.safeParse({ ...usd, originalAmount: 1.01, amountHKD: 1.01 * 7.8 }).success).toBe(true);
  }
});

it.each([".50", "0.500", " .5000 "])("accepts and normalises %s + 1.50", value => {
  const customSplits = { [id]: value, [other]: "1.50" };
  expect.soft(addExpenseSchema.safeParse({ ...bill, customSplits }).success).toBe(true);
  expect(convertForeignSplits(bill.participantIds, customSplits, 2, 1, 2))
    .toEqual({ [id]: "0.50", [other]: "1.50" });
});

it("rejects 0.501 even when rounded shares sum to the total", () => {
  const customSplits = { [id]: "0.501", [other]: "1.50" };
  expect(addExpenseSchema.safeParse({ ...bill, customSplits }).success).toBe(false);
  expect(convertForeignSplits(bill.participantIds, customSplits, 2, 1, 2)).toBeNull();
});

it("accepts a HK$10,000,001 share plus HK$1", () => {
  const customSplits = { [id]: "10000001", [other]: "1" };
  expect.soft(addExpenseSchema.safeParse({ ...bill, customSplits, amountHKD: 10000002 }).success).toBe(true);
  expect(convertForeignSplits(bill.participantIds, customSplits, 10000002, 1, 10000002))
    .toEqual({ [id]: "10000001.00", [other]: "1.00" });
});

it("caps each repayment even if the suggested debt is larger", () => {
  expect(parseRepaymentAmount("21000000", 22000000)).toEqual({ ok: false, error: "over" });
  expect(parseRepaymentAmount("20000000", 22000000)).toEqual({ ok: true, amountHKD: 20000000 });
});

it.each([".50", "0.500"])("accepts repayment %s", value => {
  expect(parseRepaymentAmount(value, 1)).toEqual({ ok: true, amountHKD: 0.5 });
});


it.each(["1.", ".", "+1", "-1", "1e2", "", "1.2.3"])("invalid money format %s", input => {
  expect(parseMoneyInput(input)).toEqual({ ok: false, reason: "format" });
});
it("checks precision before numeric conversion and enforces the cap", () => {
  for (const input of ["1.001", "0.501", "1.00000000000000001"]) {
    expect(parseMoneyInput(input)).toEqual({ ok: false, reason: "precision" });
  }
  expect(parseMoneyInput("20000000.01")).toEqual({ ok: false, reason: "max" });
  expect(parseMoneyInput(" .500 ")).toEqual({ ok: true, value: 0.5, cents: 50 });
});
it.each([".50", "0.500"])("normalises HKD shares before submission for %s", a => {
  expect(normalizeSplits(["a", "b"], { a, b: "1.50" }))
    .toEqual({ ok: true, splits: { a: "0.50", b: "1.50" } });
  expect(normalizeSplits(["a"], { a: "0.501" })).toEqual({ ok: false, reason: "precision" });
});
