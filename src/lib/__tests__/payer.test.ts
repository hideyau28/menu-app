import { expect, it } from "vitest";
import { resolvePayerId } from "@/lib/payer";

it("keeps only payers belonging to the loaded trip", () => {
  const members = [{ id: "first" }, { id: "second" }];
  expect(resolvePayerId("previous-trip", members)).toBe("first");
  expect(resolvePayerId("second", members)).toBe("second");
  expect(resolvePayerId("", members)).toBe("first");
  expect(resolvePayerId("previous-trip", [])).toBe("");
});
