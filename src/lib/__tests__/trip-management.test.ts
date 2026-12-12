import { beforeEach, expect, it, vi } from "vitest";
import { addMember, renameMember, deleteMember, regenerateTripCode, deleteTrip } from "@/app/expenses/actions";
import { getAvatarText } from "@/app/expenses/constants";
import { addMemberSchema, renameMemberSchema, deleteMemberSchema, deleteTripSchema } from "../validation";

const { query, release, limit } = vi.hoisted(() => ({ query: vi.fn(), release: vi.fn(), limit: vi.fn() }));
vi.mock("@/lib/db", () => ({ getClient: async () => ({ query, release }) }));
vi.mock("@/lib/rate-limit", () => ({ enforceRateLimit: limit }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const code = "ABCD2345";
const memberId = "11111111-1111-4111-8111-111111111111";
const member = { id: memberId, name: " Amy " };
const trip = { id: "trip", name: "Tokyo" };
let members: typeof member[];
let used: boolean;
let conflicts: number;
beforeEach(() => {
  vi.clearAllMocks();
  members = [member, { id: "other", name: "Ben" }];
  used = false;
  conflicts = 0;
  query.mockImplementation(async (sql: string) => {
    if (sql.includes("FROM trips WHERE trip_code")) return { rows: [trip] };
    if (sql.startsWith("SELECT") && sql.includes("FROM members")) return { rows: members };
    if (sql.includes("expense_participants")) return { rows: [{ used }] };
    if (sql.startsWith("INSERT INTO members")) return { rows: [{ id: "new", name: "May" }] };
    if (sql.startsWith("UPDATE trips") && conflicts-- > 0) throw { code: "23505" };
    return { rows: [] };
  });
});

it("validates trimmed names, trip codes and member ids", () => {
  expect(addMemberSchema.parse({ code: " "+code, name: " May " })).toEqual({ code, name: "May" });
  for (const name of [" ", "a".repeat(21)]) {
    expect(addMemberSchema.safeParse({ code, name }).success).toBe(false);
    expect(renameMemberSchema.safeParse({ code, memberId, newName: name }).success).toBe(false);
  }
  expect(renameMemberSchema.parse({ code, memberId, newName: "a".repeat(20) }).newName).toHaveLength(20);
  expect(deleteMemberSchema.safeParse({ code, memberId: "bad" }).success).toBe(false);
  expect(deleteTripSchema.parse({ code, confirmName: " Tokyo " }).confirmName).toBe("Tokyo");
});

it("rate limits and validates before DB access", async () => {
  expect((await addMember(code, " ")).ok).toBe(false);
  expect((await regenerateTripCode(" ")).ok).toBe(false);
  expect(limit).toHaveBeenCalledWith("mutate", 120, 60000);
  expect(query).not.toHaveBeenCalled();
});

it("locks the trip and adds a trimmed member", async () => {
  expect(await addMember(" "+code, " May ")).toEqual({ ok: true, data: { id: "new", name: "May" } });
  expect(query).toHaveBeenNthCalledWith(1, "BEGIN");
  expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("FOR UPDATE"), [code]);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO members"), [trip.id, "May"]);
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(release).toHaveBeenCalledOnce();
});

it("rejects duplicates and the 51st member", async () => {
  expect(await addMember(code,"amy")).toEqual({ ok: false, error: "已經有同名成員" });
  expect(await renameMember(code, memberId," BEN ")).toEqual({ ok: false, error: "已經有同名成員" });
  members = Array(50).fill(member);
  expect(await addMember(code,"May")).toEqual({ ok: false, error: "成員數目已經到上限" });
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
});

it("allows case changes and deletion of an unused member", async () => {
  expect((await renameMember(code, memberId," AMY ")).ok).toBe(true);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("UPDATE members"), ["AMY", memberId, trip.id]);
  expect((await deleteMember(code, memberId)).ok).toBe(true);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM members"), [memberId, trip.id]);
});

it("rejects ids outside the trip", async () => {
  members = members.slice(1);
  expect((await renameMember(code, memberId, "May")).ok).toBe(false);
  expect((await deleteMember(code, memberId)).ok).toBe(false);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("FROM members WHERE trip_id = $1"), [trip.id]);
  expect(query.mock.calls.some(([sql]) => /^(UPDATE|DELETE)/.test(sql))).toBe(false);
});

it("protects payers, participants and the last member", async () => {
  used = true;
  expect(await deleteMember(code, memberId)).toEqual({ ok: false, error: "呢位成員有記錄，唔可以刪除" });
  expect(query).toHaveBeenCalledWith(expect.stringMatching(/payer_member_id = \$1[\s\S]*expense_participants WHERE member_id = \$1/), [memberId]);
  used = false;
  members = [member];
  expect(await deleteMember(code, memberId)).toEqual({ ok: false, error: "旅程最少要有一位成員" });
});

it.each([1,5])("recovers from %i unique violations within five attempts", async n => {
  conflicts = n;
  const result = await regenerateTripCode(code);
  const updates = query.mock.calls.filter(([sql]) => sql.startsWith("UPDATE trips"));
  expect(updates).toHaveLength(n === 1 ? 2 : 5);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("ROLLBACK TO SAVEPOINT"));
  if (n === 1) {
    expect(updates[1][1]).toEqual([expect.stringMatching(/^[A-Z2-9]{8}$/), trip.id]);
    expect(result).toEqual({ ok: true, data: updates[1][1][0] });
  } else {
    expect(result.ok).toBe(false);
    expect(query).toHaveBeenLastCalledWith("ROLLBACK");
  }
});

it("deletes only after exact trimmed confirmation", async () => {
  expect(await deleteTrip(code,"tokyo")).toEqual({ ok: false, error: "旅程名稱唔啱，冇刪除" });
  expect(query).not.toHaveBeenCalledWith("DELETE FROM trips WHERE id = $1", [trip.id]);
  expect((await deleteTrip(code," Tokyo ")).ok).toBe(true);
  expect(query).toHaveBeenCalledWith("DELETE FROM trips WHERE id = $1", [trip.id]);
});

it.each([["阿明","明"],["阿May","M"],["小珍","珍"],["老黃","黃"],["大文","文"],["大","大"],["may","M"],["陳生","陳"],["🌊海","🌊"],["","?"]])("avatar for %s", (name, initial) => {
  expect(getAvatarText(name)).toBe(initial);
});
