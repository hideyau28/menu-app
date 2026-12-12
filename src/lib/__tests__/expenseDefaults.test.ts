import { expect, it } from "vitest";
import { defaultCurrency, pickFillTarget, reconcileParticipants, resolveDefaultPayer } from "../expenseDefaults";

const members = [{ id: "a" }, { id: "b" }];
const ids = ["a", "b", "c"];

it("restores standard and custom currencies but ignores invalid storage", () => {
  expect(defaultCurrency("JPY")).toBe("JPY");
  expect(defaultCurrency("NZD")).toBe("NZD");
  for (const value of [null, "", "OTHER", "JP1", "INVALID"]) expect(defaultCurrency(value)).toBe("HKD");
});

it("defaults to me while still a member", () => {
  expect(resolveDefaultPayer(members, "b")).toBe("b");
});
it("falls back after deletion or an unknown id", () => {
  expect(resolveDefaultPayer(members.slice(0, 1), "b")).toBe("a");
  expect(resolveDefaultPayer(members, "unknown")).toBe("a");
  expect(resolveDefaultPayer([], null)).toBe("");
});

it("extends everyone regardless of order and fills an empty retry", () => {
  expect(reconcileParticipants(["b", "a"], ["a", "b"], ids)).toEqual(ids);
  expect(reconcileParticipants([], [], ids)).toEqual(ids);
});
it("preserves a subset, dropping deleted members", () => {
  expect(reconcileParticipants(["b"], ["a", "b"], ids)).toEqual(["b"]);
  expect(reconcileParticipants(["b", "a"], ids, ["a", "c"])).toEqual(["a"]);
});
it("targets the last blank, including missing and whitespace values", () => {
  expect(pickFillTarget(ids, { a: "", b: "  ", c: "1" })).toBe("b");
  expect(pickFillTarget(ids, { b: "0", c: "1" })).toBe("a");
});
it("falls back to last when filled and handles no participants", () => {
  expect(pickFillTarget(ids, { a: "1", b: "2", c: "3" })).toBe("c");
  expect(pickFillTarget([], {})).toBeUndefined();
});
it("keeps the last fill target stable on an unchanged background refresh", () => {
  expect(reconcileParticipants(["b", "a"], ["a", "b"], ["a", "b"])).toEqual(["b", "a"]);
});
