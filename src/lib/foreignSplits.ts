import { MAX_AMOUNT, parseMoneyInput } from "./amountInput";
import { toCents } from "./splits";

type Splits = Record<string, string>;

export function displayForeignSplits(stored: Splits, rate: number): Splits {
  return Object.fromEntries(Object.entries(stored).map(([id, value]) =>
    [id, (toCents(Number(value) / rate) / 100).toFixed(2)]));
}

export function canReuseSplits(
  stored: Splits | null, ids: readonly string[], amount: number, original: number, displayed: Splits,
) {
  return stored !== null && toCents(amount) === toCents(original) &&
    Object.keys(stored).length === ids.length &&
    ids.every(id => Object.hasOwn(stored, id) && displayed[id]?.trim());
}

export function convertForeignSplits(
  ids: readonly string[], splits: Splits, originalAmount: number, rate: number, amountHKD: number,
): Splits | null {
  if (!ids.length || !Number.isFinite(rate) || rate <= 0) return null;
  const shares = [];
  let originalTotal = 0;
  let residual = toCents(amountHKD);
  for (const id of ids) {
    const parsed = parseMoneyInput(splits[id] ?? "");
    if (!parsed.ok || !parsed.cents) return null;
    const original = parsed.value;
    const cents = toCents(original * rate);
    shares.push({ id, original, cents });
    originalTotal += parsed.cents;
    residual -= cents;
  }
  if (originalTotal !== toCents(originalAmount) || !Number.isSafeInteger(residual) ||
      Math.abs(residual) > shares.length) return null;

  // Stable sort retains participant order for equal shares. Each rounding error is ≤ half a cent.
  const ranked = [...shares].sort((a, b) => b.original - a.original);
  for (let i = 0; i < Math.abs(residual); i++) ranked[i].cents += Math.sign(residual);
  if (shares.some(s => s.cents <= 0 || s.cents > MAX_AMOUNT * 100)) return null;
  return Object.fromEntries(shares.map(s => [s.id, (s.cents / 100).toFixed(2)]));
}
