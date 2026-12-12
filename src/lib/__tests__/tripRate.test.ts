import { expect, it } from "vitest";
import { tripRateFor, selectRate } from "../tripRate";

const row = { date: "2026-12-11", originalCurrency: "JPY", originalAmount: 100, amountHKD: 5 };
it("picks latest date then first returned valid expense", () => {
  expect(tripRateFor([
    { ...row, date: "2026-12-10", amountHKD: 8 },
    { ...row, originalAmount: 0 }, { ...row, amountHKD: Infinity },
    { ...row, category: "settlement", amountHKD: 10 },
    { ...row, originalCurrency: "USD", amountHKD: 12 },
    row, { ...row, amountHKD: 6 },
  ], "JPY")).toEqual({ date: row.date, rate: 0.05 });
  expect(tripRateFor([row], "EUR")).toBeNull();
});
it("prefers session then trip then device then missing", () => {
  const trip = tripRateFor([row], "JPY");
  expect(selectRate("0.04", trip, "1")).toBe("0.04");
  expect(selectRate(undefined, trip, "1")).toBe("0.05");
  expect(selectRate(undefined, null, "1")).toBe("1");
  expect(selectRate(undefined, null, undefined)).toBe("");
});
it("prefers the largest original amount on the latest date for precision", () => {
  // ¥7 at 0.0521 is stored as HK$0.36 (implied 0.0514); ¥12,000 is HK$625.20 (0.0521).
  const small = { ...row, originalAmount: 7, amountHKD: 0.36 };
  const large = { ...row, originalAmount: 12000, amountHKD: 625.2 };
  expect(tripRateFor([small, large], "JPY")?.rate).toBeCloseTo(0.0521, 6);
  expect(tripRateFor([large, small], "JPY")?.rate).toBeCloseTo(0.0521, 6);
});
