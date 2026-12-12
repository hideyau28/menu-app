import { expect, it } from "vitest";
import { formatOriginalAmount } from "@/app/expenses/constants";

it.each(["JPY", "KRW", "TWD", "VND", "IDR"])("shows whole units for %s", (currency) => {
  expect(formatOriginalAmount(12.5, currency)).toBe("13");
});

it("keeps cents and trailing zeroes for USD", () => {
  expect(formatOriginalAmount(12.5, "USD")).toBe("12.50");
});
