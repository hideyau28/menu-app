import { expect, it } from "vitest";
import { customTitleOf, displayTitle, resolveTitle } from "../expenseTitle";

it("uses the typed name, trimmed", () => {
  expect(resolveTitle("  一蘭拉麵 ", "dining")).toBe("一蘭拉麵");
});
it("falls back to the category label when the name is blank", () => {
  expect(resolveTitle("", "dining")).toBe("餐飲");
  expect(resolveTitle("   ", "transport")).toBe("交通");
  expect(resolveTitle("", "unknown")).toBe("其他");
});

it("treats stored category labels as no custom name", () => {
  for (const title of ["餐飲", "交通", "其他", "Dining", "Other", "", "  "]) {
    expect(customTitleOf(title)).toBe("");
  }
  expect(customTitleOf(null)).toBe("");
  expect(customTitleOf("自助餐")).toBe("自助餐");
});

it("shows the custom name, otherwise the translated category", () => {
  expect(displayTitle("一蘭拉麵", "Dining")).toBe("一蘭拉麵");
  expect(displayTitle("餐飲", "Dining")).toBe("Dining");
  expect(displayTitle("交通", "交通")).toBe("交通");
});
