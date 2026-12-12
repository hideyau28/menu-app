import { expect, it } from "vitest";
import { convertForeignSplits, displayForeignSplits, canReuseSplits } from "../foreignSplits";
import { splitTotalCents, toCents } from "../splits";
import { addExpenseSchema } from "../validation";

it("converts JPY 10000 three ways and passes server validation", () => {
  const ids = [1, 2, 3].map(n => "11111111-1111-4111-8111-11111111111" + n);
  const shares = { [ids[0]]: "3333", [ids[1]]: "3333", [ids[2]]: "3334" };
  const customSplits = convertForeignSplits(ids, shares, 10000, 0.0521, 521);
  expect(splitTotalCents(customSplits!)).toBe(52100);
  expect(addExpenseSchema.safeParse({
    code: "ABCD2345", title: "Food", category: "dining", date: "2026-12-12",
    payerId: ids[0], participantIds: ids, amountHKD: 521, originalAmount: 10000,
    originalCurrency: "JPY", customSplits,
  }).success).toBe(true);
});
it("subtracts negative residual in participant order for JPY 1", () => {
  expect(convertForeignSplits(["b","a"], { a:"0.50", b:"0.50" }, 1, 0.05, 0.05))
    .toEqual({ b:"0.02", a:"0.03" });
});
it("adds positive residual to largest share", () => {
  expect(convertForeignSplits(["a","b"], { a:"1", b:"2.30" }, 3.3, 0.014, 0.0462))
    .toEqual({ a:"0.01", b:"0.04" });
});
it("rejects mismatched, malformed or unrepresentable shares", () => {
  for (const a of ["0.49", "0.501", "0.50abc"]) {
    expect(convertForeignSplits(["a","b"], { a, b:"0.50" }, 1, 0.05, 0.05)).toBeNull();
  }
  expect(convertForeignSplits(["a","b"], { a:"0.01", b:"0.99" }, 1, 0.05, 0.05)).toBeNull();
});
it("conserves cents deterministically across rates", () => {
  for (let i = 1; i <= 100; i++) {
    const rate = i / 1000;
    const args = [["a","b","c"], { a:"100", b:"101", c:"102" }, 303, rate, 303 * rate] as const;
    const result = convertForeignSplits(...args);
    expect(splitTotalCents(result!)).toBe(toCents(303 * rate));
    expect(convertForeignSplits(...args)).toEqual(result);
  }
});
it("preserves untouched HKD despite display rounding only for the same bill", () => {
  const stored = { a:"1.01", b:"1.99" };
  const displayed = displayForeignSplits(stored, 3);
  expect(displayed).toEqual({ a:"0.34", b:"0.66" });
  expect(canReuseSplits(stored, ["a","b"], 1, 1, displayed)).toBe(true);
  expect(canReuseSplits(stored, ["a","c"], 1, 1, displayed)).toBe(false);
  expect(canReuseSplits(stored, ["a","b"], 2, 1, displayed)).toBe(false);
  expect(canReuseSplits(null, ["a","b"], 1, 1, displayed)).toBe(false);
});

it("does not reuse hidden HKD amounts after a participant is reselected with a blank share", () => {
  const stored = { a: "1.01", b: "1.99" };
  expect(canReuseSplits(stored, ["a", "b"], 1, 1, { a: "0.34", b: "" })).toBe(false);
});

it("assigns multiple residual cents to distinct largest shares", () => {
  const shares = { a: "1.49", b: "3.49", c: "4.49", d: "2.49" };
  expect(convertForeignSplits(Object.keys(shares), shares, 11.96, 0.01, 0.1196))
    .toEqual({ a: "0.01", b: "0.04", c: "0.05", d: "0.02" });
});
