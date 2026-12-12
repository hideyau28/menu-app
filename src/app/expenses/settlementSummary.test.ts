import { expect, it } from "vitest";
import { translations } from "@/contexts/LanguageContext";
import { settlementSummary } from "./settlementSummary";

const { zh, en } = translations;
const row = (from: string, to: string, amount: number) =>
  ({ from, to, fromId: from, toId: to, amount });
const incoming = row("阿明", "me", 188.3);
const outgoing = row("me", "Ken", 20);

it("omits unrelated settlements and an unset identity", () => {
  expect(settlementSummary([incoming], null, zh)).toEqual([]);
  expect(settlementSummary([incoming], "Ken", zh)).toEqual([]);
});

it("keeps both names and amounts on separate lines for mixed directions", () => {
  expect(settlementSummary([outgoing, incoming], "me", zh)).toEqual([
    "阿明要還 HK$188.30 俾你", "你要還 HK$20.00 俾Ken",
  ]);
});

it("rounds each suggestion to cents before adding and skips unrelated rows", () => {
  const rows = [incoming, row("Ken", "me", 1.234), row("珍", "me", 2.344), row("珍", "Ken", 9)];
  expect(settlementSummary(rows, "me", zh)).toEqual(["3 位要還錢俾你，合共 HK$191.87"]);
  expect(settlementSummary(rows, "me", en)).toEqual(["3 people owe you HK$191.87 in total"]);
});

it("summarizes multiple creditors", () => {
  const rows = [outgoing, row("me", "珍", 1000)];
  expect(settlementSummary(rows, "me", zh)).toEqual(["你要還錢俾 2 位，合共 HK$1,020.00"]);
  expect(settlementSummary(rows, "me", en)).toEqual(["You owe 2 people HK$1,020.00 in total"]);
});
