import { resolvePayerId } from "./payer";

export function defaultCurrency(saved: string | null) {
  return saved && /^[A-Z]{3}$/.test(saved) &&
    (typeof Intl.supportedValuesOf !== "function" || Intl.supportedValuesOf("currency").includes(saved))
    ? saved : "HKD";
}

export function resolveDefaultPayer(members: readonly { id: string }[], meId: string | null) {
  return resolvePayerId(meId ?? "", members);
}

export function reconcileParticipants(selected: string[], previous: string[], current: string[]) {
  const remaining = selected.filter(id => current.includes(id));
  if (!remaining.length) return current;
  const added = current.some(id => !previous.includes(id));
  if (added && previous.every(id => selected.includes(id))) return current;
  return remaining;
}

export function pickFillTarget(participantIds: string[], customSplits: Record<string, string>) {
  return participantIds.findLast(id => !customSplits[id]?.trim()) ?? participantIds.at(-1);
}
