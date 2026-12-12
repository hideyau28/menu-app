import { expect, it, vi } from "vitest";
import { headers } from "next/headers";
import { addExpense, updateExpense, createTrip, renameTrip, deleteExpense } from "@/app/expenses/actions";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getClient: async () => ({ query, release: vi.fn() }) }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it.each([{ save: addExpense }, { save: updateExpense }])("$save.name writes trimmed fields", async ({ save }) => {
  const id = "11111111-1111-4111-8111-111111111111";
  query.mockClear().mockResolvedValue({ rows: [{ id }] });
  const result = await save({
    code: " ABCD2345 ", expenseId: id, payerId: id, participantIds: [id],
    title: "  lunch  ", note: "  noodles ", date: "2026-06-09", amountHKD: 100,
  });
  expect(result).toStrictEqual({ ok: true, data: undefined });
  expect(query).toHaveBeenCalledWith(
    expect.stringMatching(/INSERT INTO expenses|UPDATE expenses/),
    expect.arrayContaining(["lunch", "noodles"]),
  );
});

it("returns the Chinese validation issue before accessing the DB", async () => {
  query.mockReset();
  expect(await createTrip("", ["A", "B"])).toEqual({ ok: false, error: "請輸入旅程名稱" });
  expect(query).not.toHaveBeenCalled();
});

it("hides unexpected database details", async () => {
  query.mockReset().mockRejectedValueOnce(new Error("private DB error"));
  expect(await renameTrip("ABCD2345", "東京")).toEqual({ ok: false, error: "出咗啲問題，請再試一次" });
});

it("returns a Cantonese message for a missing record", async () => {
  query.mockReset().mockResolvedValue({ rows: [] })
    .mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [{ id: "trip" }] });
  expect(await deleteExpense("ABCD2345", "11111111-1111-4111-8111-111111111111"))
    .toEqual({ ok: false, error: "搵唔到呢筆記錄" });
  expect(query).toHaveBeenCalledWith("ROLLBACK");
});

it.each([1999, 2000, 2001])("checks the trip limit at %i expenses", async (count) => {
  const id = "11111111-1111-4111-8111-111111111111";
  query.mockReset().mockImplementation(async (sql: string) => ({
    rows: /COUNT\(/i.test(sql) ? [{ count }] : [{ id }],
  }));
  const result = await addExpense({
    code: "ABCD2345", payerId: id, participantIds: [id],
    title: "lunch", date: "2026-06-09", amountHKD: 100,
  });
  if (count === 1999) {
    expect(result.ok).toBe(true);
  } else {
    expect(result).toEqual({ ok: false, error: "呢個旅程嘅記錄已經到上限（2000 筆）" });
    expect(query).toHaveBeenCalledWith("ROLLBACK");
    expect(query).not.toHaveBeenCalledWith(expect.stringContaining("INSERT INTO expenses"), expect.anything());
  }
});

it.each([1, 5])("handles %i trip code conflicts within five attempts", async (conflicts) => {
  let attempts = 0;
  query.mockReset().mockImplementation(async (sql: string) => {
    if (!sql.includes("INSERT INTO trips")) return { rows: [] };
    return { rows: ++attempts <= conflicts ? [] : [{ id: "trip" }] };
  });
  const result = await createTrip("東京", ["A", "B"]);
  const inserts = query.mock.calls.filter(([sql]) => sql.includes("INSERT INTO trips"));
  expect(inserts).toHaveLength(conflicts === 1 ? 2 : 5);
  expect(inserts[0][0]).toContain("ON CONFLICT (trip_code) DO NOTHING RETURNING id");
  if (conflicts === 1) {
    expect(result).toEqual({ ok: true, data: { code: inserts[1][1][1] } });
    expect(query).toHaveBeenCalledWith("COMMIT");
  } else {
    expect(result.ok).toBe(false);
    expect(query).toHaveBeenCalledWith("ROLLBACK");
  }
});

it("returns the rate limit message without reaching the database", async () => {
  query.mockReset();
  vi.mocked(headers).mockResolvedValueOnce(new Headers({ "x-real-ip": "192.0.2.1" }));
  const { rateLimit } = await import("../rate-limit");
  for (let i = 0; i < 120; i++) rateLimit("mutate:192.0.2.1", 120, 60_000);
  expect(await renameTrip("ABCD2345", "東京")).toEqual({
    ok: false, error: "操作太頻繁，請稍後再試",
  });
  expect(query).not.toHaveBeenCalled();
});
