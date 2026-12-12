import { toCents } from "./splits";

// Keep integer cents within Postgres int4. Re-exported by validation.ts.
export const MAX_AMOUNT = 20_000_000;

type InvalidInput = { ok: false; reason: "format" | "precision" | "max" };

export function parseMoneyInput(input: string):
  { ok: true; value: number; cents: number } | InvalidInput {
  const text = input.trim();
  if (!/^(?:\d+|\d*\.\d+)$/.test(text)) return { ok: false, reason: "format" };
  const fraction = text.split(".")[1] ?? "";
  if (/[1-9]/.test(fraction.slice(2))) return { ok: false, reason: "precision" };
  const value = Number(text);
  if (value > MAX_AMOUNT) return { ok: false, reason: "max" };
  return { ok: true, value, cents: toCents(value) };
}

export function normalizeSplits(ids: readonly string[], input: Record<string, string>):
  { ok: true; splits: Record<string, string> } | InvalidInput {
  const splits: Record<string, string> = {};
  for (const id of ids) {
    const parsed = parseMoneyInput(input[id] ?? "");
    if (!parsed.ok) return parsed;
    if (!parsed.cents) return { ok: false, reason: "format" };
    splits[id] = parsed.value.toFixed(2);
  }
  return { ok: true, splits };
}
