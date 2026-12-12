import { expect, it } from "vitest";
import { parseRepaymentAmount } from "../repayment";

it("accepts partial and full repayments in cents", () => {
  for (const value of ["0.01", " 2.5 ", "10.10"]) {
    expect(parseRepaymentAmount(value, 10.099999)).toEqual({ ok: true, amountHKD: Number(value) });
  }
  expect(parseRepaymentAmount("10.11", 10.1)).toEqual({ ok: false, error: "over" });
});
it.each(["", "0", "-1", "0.001", "1e1", "2a"])("rejects invalid repayment %s", value => {
  expect(parseRepaymentAmount(value, 20)).toEqual({ ok: false, error: "invalid" });
});
