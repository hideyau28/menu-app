import { expect, it, vi } from "vitest";
import { addExpense, updateExpense } from "@/app/expenses/actions";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getClient: async () => ({ query, release: vi.fn() }) }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it.each([{ save: addExpense }, { save: updateExpense }])("$save.name writes trimmed fields", async ({ save }) => {
  const id = "11111111-1111-4111-8111-111111111111";
  query.mockClear().mockResolvedValue({ rows: [{ id }] });
  await save({
    code: " ABCD2345 ", expenseId: id, payerId: id, participantIds: [id],
    title: "  lunch  ", note: "  noodles ", date: "2026-06-09", amountHKD: 100,
  });
  expect(query).toHaveBeenCalledWith(
    expect.stringMatching(/INSERT INTO expenses|UPDATE expenses/),
    expect.arrayContaining(["lunch", "noodles"]),
  );
});
