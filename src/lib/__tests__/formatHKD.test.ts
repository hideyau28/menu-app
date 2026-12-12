import { expect, it } from "vitest";
import { formatHKD } from "../formatHKD";

it.each([
  [-0, "HK$0.00"],
  [-1.4e-14, "HK$0.00"],
  [0.00499, "HK$0.00"],
  [-0.005, "HK$-0.01"],
  [1234.5, "HK$1,234.50"],
  [12.345, "HK$12.35"], // Intl rounds ties away from zero by default.
] as const)("formats %s for display", (value, expected) => {
  expect(formatHKD(value)).toBe(expected);
});
