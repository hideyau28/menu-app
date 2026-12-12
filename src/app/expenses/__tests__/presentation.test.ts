import { expect, it } from "vitest";
import { formatOriginalAmount } from "../constants";
import { actionMessage, hasDuplicateNames, rolloverDate, unwrapForDisplay } from "../components/presentation";

it("groups currency digits without changing display precision", () => {
  expect(formatOriginalAmount(1200, "JPY")).toBe("1,200");
  expect(formatOriginalAmount(1200.5, "USD")).toBe("1,200.50");
});

it("ignores blank names and detects trimmed case-insensitive duplicates", () => {
  expect(hasDuplicateNames([" Amy", "amy "])).toBe(true);
  expect(hasDuplicateNames(["", " ", "Amy", "May"])).toBe(false);
});

it("only advances a non-editing form still set to the previous today", () => {
  expect(rolloverDate("old", "old", "new", false)).toBe("new");
  expect(rolloverDate("old", "old", "new", true)).toBe("old");
  expect(rolloverDate("chosen", "old", "new", false)).toBe("chosen");
});

it("passes through action results only and replaces transport errors", () => {
  for (const error of [new TypeError("Load failed"), new Error("Failed to fetch")]) {
    expect(actionMessage(error, "offline", "fallback")).toBe("offline");
  }
  expect(actionMessage(new Error("internal"), "offline", "fallback")).toBe("fallback");
  expect(() => unwrapForDisplay({ ok: false, error: "server message" })).toThrow("server message");
  try {
    unwrapForDisplay({ ok: false, error: "server message" });
  } catch (error) {
    expect(actionMessage(error, "offline", "fallback")).toBe("server message");
  }
});
