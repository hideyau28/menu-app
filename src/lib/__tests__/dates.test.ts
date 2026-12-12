import { expect, it, vi } from "vitest";
import { formatExpenseDate, todayLocalISODate } from "@/lib/dates";

it("handles cleared and invalid expense dates safely", () => {
  expect(formatExpenseDate("", "zh")).toBe("");
  expect(formatExpenseDate("invalid", "en")).toBe("");
  expect(formatExpenseDate("2026-02-30", "zh")).toBe("");
});

it("displays the selected calendar day in both languages", () => {
  expect(formatExpenseDate("2026-06-09", "zh")).toBe("6月9日");
  expect(formatExpenseDate("2026-06-09", "en")).toBe("Jun 9");
});

it("pads the local month and day", () => {
  expect(todayLocalISODate(new Date(2026, 1, 3, 12))).toBe("2026-02-03");
});

it("uses January 1 in Hong Kong while UTC is still December 31", () => {
  vi.stubEnv("TZ", "Asia/Hong_Kong");
  try {
    const now = new Date("2025-12-31T16:15:00Z");
    expect(now.getDate()).toBe(1);
    expect(todayLocalISODate(now)).toBe("2026-01-01");
  } finally {
    vi.unstubAllEnvs();
  }
});
