export function resolvePayerId(previous: string, members: readonly { id: string }[]) {
  return members.some((member) => member.id === previous) ? previous : (members[0]?.id ?? "");
}
