import { describe, expect, it } from "vitest";
import { getEditRate, resolveEditedAmountHKD } from "../editedAmount";

const jpy = { originalCurrency: "JPY", originalAmount: 10000, amountHKD: 520 };

describe("resolveEditedAmountHKD", () => {
  const editRate = getEditRate(jpy);
  const edit = { editRate, newCurrency: "JPY", newAmount: 10000, currentRate: 0.0515 };

  it("preserves the exact HKD amount for the same cents", () => {
    expect(resolveEditedAmountHKD(edit)).toBe(520);
    expect(resolveEditedAmountHKD({ ...edit, newAmount: 10000.004 })).toBe(520);
  });

  it("uses the recorded rate for a changed amount", () => {
    expect(resolveEditedAmountHKD({ ...edit, newAmount: 12000 })).toBe(12000 * (520 / 10000));
  });

  it("uses the current rate after changing currency", () => {
    expect(resolveEditedAmountHKD({ ...edit, newCurrency: "USD", currentRate: 7.8 })).toBe(78000);
  });

  it("uses the entered HKD amount directly", () => {
    const hkd = getEditRate({ ...jpy, originalCurrency: "HKD" });
    expect(hkd).toBeNull();
    expect(resolveEditedAmountHKD({ ...edit, editRate: hkd, newCurrency: "HKD" })).toBe(10000);
  });

  it.each([0, NaN])("works without a device rate (%s)", (currentRate) => {
    expect(resolveEditedAmountHKD({ ...edit, currentRate })).toBe(520);
    expect(resolveEditedAmountHKD({ ...edit, currentRate, newAmount: 5000 })).toBe(260);
  });

  it.each([null, 0, -1])("ignores invalid original amounts (%s)", (originalAmount) => {
    expect(getEditRate({ ...jpy, originalAmount })).toBeNull();
  });
});
