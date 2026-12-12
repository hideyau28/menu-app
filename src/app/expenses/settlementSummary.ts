import type { translations } from "@/contexts/LanguageContext";
import { formatHKD } from "@/lib/formatHKD";
import type { computeSettlements } from "@/lib/settlement";
import { toCents } from "@/lib/splits";

type Suggestions = ReturnType<typeof computeSettlements>;

function displayTotal(rows: Suggestions) {
  return formatHKD(rows.reduce((sum, row) => sum + toCents(row.amount), 0) / 100);
}

export function settlementSummary(rows: Suggestions, meId: string | null, t: typeof translations.zh) {
  if (!meId) return [];
  const incoming = rows.filter(row => row.toId === meId);
  const outgoing = rows.filter(row => row.fromId === meId);
  const lines: string[] = [];
  if (incoming.length) {
    const amount = displayTotal(incoming);
    lines.push(incoming.length === 1
      ? t.owedToMe(incoming[0].from, amount)
      : t.owedToMeMany(incoming.length, amount));
  }
  if (outgoing.length) {
    const amount = displayTotal(outgoing);
    lines.push(outgoing.length === 1
      ? t.iOwe(amount, outgoing[0].to)
      : t.iOweMany(outgoing.length, amount));
  }
  return lines;
}
