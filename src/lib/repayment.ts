import { MAX_AMOUNT, parseMoneyInput } from "./amountInput";
import { toCents } from "./splits";

export function repaymentLimit(suggested: number) {
  return Math.min(suggested, MAX_AMOUNT);
}

export function parseRepaymentAmount(input: string, maxHKD: number):
  { ok: true; amountHKD: number } | { ok: false; error: "invalid" | "over" } {
  const parsed = parseMoneyInput(input);
  if (!Number.isFinite(maxHKD)) return { ok: false, error: "invalid" };
  if (!parsed.ok) return { ok: false, error: parsed.reason === "max" ? "over" : "invalid" };
  if (!parsed.cents) return { ok: false, error: "invalid" };
  if (parsed.cents > toCents(repaymentLimit(maxHKD))) return { ok: false, error: "over" };
  return { ok: true, amountHKD: parsed.value };
}
