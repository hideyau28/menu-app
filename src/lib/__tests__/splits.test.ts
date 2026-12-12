import { describe, expect, it } from "vitest";
import { fillRemainder, splitDifferenceCents, splitTotalCents, toCents } from "../splits";

it("toCents follows the storage rounding for converted and half-cent amounts", () => {
  expect(toCents(515.3725)).toBe(51537);
  expect(toCents(1.125)).toBe(113);
  expect(toCents(1.005)).toBe(100);
});

it("splitTotalCents rounds each share separately and ignores empty or invalid inputs", () => {
  expect(splitTotalCents({ a: "1.125", b: "1.125", c: "", d: "abc" })).toBe(226);
});

it("splitDifferenceCents is positive when short and negative when over", () => {
  expect(splitDifferenceCents(100, { a: "99.99" })).toBe(1);
  expect(splitDifferenceCents(100, { a: "100.01" })).toBe(-1);
  expect(splitDifferenceCents(515.3725, { a: "257.69", b: "257.68" })).toBe(0);
});

describe("fillRemainder", () => {
  it("replaces only the target without changing the original", () => {
    const splits = Object.freeze({ a: "33.33", b: "33.33", c: "33.33" });
    expect(fillRemainder(100, splits, "c")).toEqual({ a: "33.33", b: "33.33", c: "33.34" });
    expect(splits.c).toBe("33.33");
  });

  it("reduces an overpayment and formats the result to two decimals", () => {
    expect(fillRemainder(100, { a: "45", b: "60" }, "a")).toEqual({ a: "40.00", b: "60" });
  });

  it("fills a blank share using rounded cents", () => {
    expect(fillRemainder(515.3725, { a: "257.69", b: "" }, "b")?.b).toBe("257.68");
  });

  it.each(["100", "101"])("returns null when others already allocated %s of 100", (a) => {
    expect(fillRemainder(100, { a, b: "5" }, "b")).toBeNull();
  });
});
