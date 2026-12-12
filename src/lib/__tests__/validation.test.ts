import { describe, it, expect } from "vitest";
import {
  createTripSchema,
  addExpenseSchema,
  updateExpenseSchema,
  deleteExpenseSchema,
  renameTripSchema,
  tripCodeSchema,
  parseOrThrow,
  MAX_AMOUNT,
} from "@/lib/validation";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

function validExpense(overrides: Record<string, unknown> = {}) {
  return {
    code: "ABCD2345",
    title: "餐飲",
    category: "dining",
    note: "lunch",
    date: "2026-06-09",
    payerId: UUID_A,
    participantIds: [UUID_A, UUID_B],
    amountHKD: 100,
    originalCurrency: "JPY",
    originalAmount: 2000,
    ...overrides,
  };
}

describe("createTripSchema", () => {
  it("accepts a valid trip", () => {
    const r = createTripSchema.safeParse({ name: "東京之旅", memberNames: ["阿明", "Alex"] });
    expect(r.success).toBe(true);
  });

  it("rejects fewer than 2 members", () => {
    const r = createTripSchema.safeParse({ name: "Trip", memberNames: ["阿明"] });
    expect(r.success).toBe(false);
  });

  it("rejects an empty trip name", () => {
    expect(createTripSchema.safeParse({ name: "  ", memberNames: ["a", "b"] }).success).toBe(false);
  });

  it("rejects a trip name over 50 chars", () => {
    expect(
      createTripSchema.safeParse({ name: "x".repeat(51), memberNames: ["a", "b"] }).success,
    ).toBe(false);
  });

  it("rejects a member name over 20 chars", () => {
    expect(
      createTripSchema.safeParse({ name: "Trip", memberNames: ["a", "y".repeat(21)] }).success,
    ).toBe(false);
  });
});

describe("deleteExpenseSchema", () => {
  it("rejects temporary IDs and accepts a UUID with a trimmed trip code", () => {
    const code = " ABCD2345 ";
    expect(deleteExpenseSchema.safeParse({ code, expenseId: "temp-123" }).success).toBe(false);
    expect(parseOrThrow(deleteExpenseSchema, { code, expenseId: UUID_A })).toEqual({
      code: "ABCD2345", expenseId: UUID_A,
    });
  });
});

describe("addExpenseSchema", () => {
  it("returns trimmed title and note", () => {
    const input = validExpense({ title: " 餐飲 ", note: " lunch " });
    expect(parseOrThrow(addExpenseSchema, input)).toMatchObject({ title: "餐飲", note: "lunch" });
  });

  it("removes padding longer than the title limit", () => {
    const input = validExpense({ title: " ".repeat(500_000) + "x" });
    expect(parseOrThrow(addExpenseSchema, input).title).toBe("x");
  });

  it("accepts a valid expense", () => {
    expect(addExpenseSchema.safeParse(validExpense()).success).toBe(true);
  });

  it("accepts an expense with no optional fields", () => {
    const r = addExpenseSchema.safeParse({
      code: "ABCD2345",
      title: "其他",
      date: "2026-06-09",
      payerId: UUID_A,
      participantIds: [UUID_A],
      amountHKD: 50,
    });
    expect(r.success).toBe(true);
  });

  it("rejects a non-positive amount", () => {
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: 0 })).success).toBe(false);
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: -5 })).success).toBe(false);
  });

  it("rejects an amount above MAX_AMOUNT (int4 overflow guard)", () => {
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: MAX_AMOUNT + 1 })).success).toBe(false);
  });

  it("accepts an amount exactly at MAX_AMOUNT", () => {
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: MAX_AMOUNT })).success).toBe(true);
  });

  it("rejects a non-finite amount", () => {
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: Infinity })).success).toBe(false);
    expect(addExpenseSchema.safeParse(validExpense({ amountHKD: NaN })).success).toBe(false);
  });

  it("rejects an empty participant list", () => {
    expect(addExpenseSchema.safeParse(validExpense({ participantIds: [] })).success).toBe(false);
  });

  it("rejects a non-uuid payer / participant", () => {
    expect(addExpenseSchema.safeParse(validExpense({ payerId: "not-a-uuid" })).success).toBe(false);
    expect(addExpenseSchema.safeParse(validExpense({ participantIds: ["nope"] })).success).toBe(false);
  });

  it("rejects an invalid date", () => {
    expect(addExpenseSchema.safeParse(validExpense({ date: "2026-13-40" })).success).toBe(false);
    expect(addExpenseSchema.safeParse(validExpense({ date: "09/06/2026" })).success).toBe(false);
  });

  it("rejects a currency code with digits/symbols", () => {
    expect(addExpenseSchema.safeParse(validExpense({ originalCurrency: "JP1" })).success).toBe(false);
  });

  it("accepts valid custom splits and rejects negative ones", () => {
    expect(
      addExpenseSchema.safeParse(validExpense({ customSplits: { [UUID_A]: "60", [UUID_B]: "40" } })).success,
    ).toBe(true);
    expect(
      addExpenseSchema.safeParse(validExpense({ customSplits: { [UUID_A]: "-1" } })).success,
    ).toBe(false);
  });
});

describe("custom split server-side checks", () => {
  const UUID_C = "33333333-3333-4333-8333-333333333333";
  const withSplits = (customSplits: Record<string, string>, overrides: Record<string, unknown> = {}) =>
    validExpense({ amountHKD: 100, customSplits, ...overrides });
  const addOk = (p: unknown) => addExpenseSchema.safeParse(p).success;
  const updateOk = (p: Record<string, unknown>) =>
    updateExpenseSchema.safeParse({ ...p, expenseId: UUID_A }).success;

  it.each(["30", "38.99", "39", "40.01"])("rejects 60 + %s for 100", (second) => {
    const p = withSplits({ [UUID_A]: "60", [UUID_B]: second });
    expect([addOk(p), updateOk(p)]).toEqual([false, false]);
  });

  it.each([
    ["33.33", false],
    ["33.34", true],
  ] as const)("checks %s + 33.33 + 33.33 for 100", (first, valid) => {
    const p = withSplits(
      { [UUID_A]: first, [UUID_B]: "33.33", [UUID_C]: "33.33" },
      { participantIds: [UUID_A, UUID_B, UUID_C] },
    );
    expect([addOk(p), updateOk(p)]).toEqual([valid, valid]);
  });

  it("accepts splits matching the converted HKD total in cents", () => {
    const p = withSplits(
      { [UUID_A]: "257.69", [UUID_B]: "257.68" },
      { amountHKD: 515.3725, originalCurrency: "JPY", originalAmount: 10000 },
    );
    expect([addOk(p), updateOk(p)]).toEqual([true, true]);
  });

  it("2. rejects splits missing a participant", () => {
    const p = withSplits({ [UUID_A]: "60" });
    expect(addOk(p)).toBe(false);
    expect(updateOk(p)).toBe(false);
  });

  it("3. rejects a zero split for a participant", () => {
    const p = withSplits({ [UUID_A]: "100", [UUID_B]: "0" });
    expect(addOk(p)).toBe(false);
    expect(updateOk(p)).toBe(false);
  });

  it("4. rejects split keys that are not participants", () => {
    const p = withSplits({ [UUID_A]: "50", [UUID_B]: "50", [UUID_C]: "10" });
    expect(addOk(p)).toBe(false);
    expect(updateOk(p)).toBe(false);
  });

  it("5. keeps accepting matching splits and equal split", () => {
    expect(addOk(withSplits({ [UUID_A]: "60", [UUID_B]: "40" }))).toBe(true);
    expect(updateOk(withSplits({ [UUID_A]: "60", [UUID_B]: "40" }))).toBe(true);
    expect(addOk(validExpense({ amountHKD: 100 }))).toBe(true); // no customSplits
    // foreign currency: splits compared against amountHKD, not originalAmount
    expect(
      addOk(withSplits({ [UUID_A]: "60", [UUID_B]: "40" }, { originalCurrency: "JPY", originalAmount: 2000 })),
    ).toBe(true);
  });
});

describe("updateExpenseSchema", () => {
  it("requires a uuid expenseId", () => {
    expect(updateExpenseSchema.safeParse(validExpense()).success).toBe(false); // missing expenseId
    expect(
      updateExpenseSchema.safeParse({ ...validExpense(), expenseId: UUID_A }).success,
    ).toBe(true);
  });
});

describe("renameTripSchema", () => {
  it("validates code + new name", () => {
    expect(renameTripSchema.safeParse({ code: "ABCD2345", newName: "新名" }).success).toBe(true);
    expect(renameTripSchema.safeParse({ code: "ABCD2345", newName: "" }).success).toBe(false);
  });
});

describe("tripCodeSchema", () => {
  it("rejects empty and over-long codes", () => {
    expect(tripCodeSchema.safeParse("").success).toBe(false);
    expect(tripCodeSchema.safeParse("x".repeat(17)).success).toBe(false);
  });
});

describe("parseOrThrow", () => {
  it("returns parsed data on success", () => {
    const r = parseOrThrow(renameTripSchema, { code: "ABCD2345", newName: "ok" });
    expect(r.newName).toBe("ok");
  });

  it("throws a friendly message on failure", () => {
    expect(() => parseOrThrow(renameTripSchema, { code: "ABCD2345", newName: "" })).toThrow(
      "請輸入旅程名稱",
    );
  });
});

for (const [name, schema] of [["add", addExpenseSchema], ["update", updateExpenseSchema]] as const) {
  describe(name + " settlement", () => {
    const payment = validExpense({
      expenseId: UUID_B, category: "settlement", title: "還款",
      originalCurrency: "HKD", originalAmount: 100, participantIds: [UUID_B],
    });

    it("accepts a payment to one other member", () => {
      expect(schema.safeParse(payment).success).toBe(true);
    });

    it.each([
      { participantIds: [] },
      { participantIds: [UUID_B, "33333333-3333-4333-8333-333333333333"] },
      { participantIds: [UUID_A] },
      { customSplits: { [UUID_B]: "100" } },
    ])("rejects malformed payment %j", (override) => {
      expect(() => parseOrThrow(schema, { ...payment, ...override })).toThrow("還款記錄格式唔啱");
    });

    it("still accepts ordinary custom expenses including the payer", () => {
      expect(schema.safeParse(validExpense({
        expenseId: UUID_B, customSplits: { [UUID_A]: "60", [UUID_B]: "40" },
      })).success).toBe(true);
    });
  });
}
