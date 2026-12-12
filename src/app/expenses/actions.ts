"use server";

import { type ActionResult, UserFacingError, toActionError } from "@/lib/action-result";
import { randomInt } from "crypto";
import { query, getClient } from "@/lib/db";
import { revalidatePath } from "next/cache";
import {
  parseOrThrow,
  createTripSchema,
  addMemberSchema, renameMemberSchema, deleteMemberSchema, deleteTripSchema,
  addExpenseSchema,
  updateExpenseSchema,
  deleteExpenseSchema,
  renameTripSchema,
  tripCodeSchema,
} from "@/lib/validation";
import { enforceRateLimit } from "@/lib/rate-limit";

// 用加密級亂數生成旅程碼（取代 Math.random，避免可預測 / 被枚舉）
function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(randomInt(chars.length));
  }
  return code;
}

const MAX_CODE_ATTEMPTS = 5;

// Fix #1: Removed post-COMMIT verify logic that could cause double-ROLLBACK
// Fix #10: Added server-side input sanitization
export async function createTrip(name: string, memberNames: string[]): Promise<ActionResult<{ code: string }>> {
  try {
    await enforceRateLimit("createTrip", 20, 60_000);

    // 邊界驗證（Zod）：先過濾空白成員，再驗證
    const filteredMembers = memberNames.map((n) => n.trim()).filter(Boolean);
    const input = parseOrThrow(createTripSchema, { name, memberNames: filteredMembers });
    const trimmedName = input.name;
    const trimmedMembers = input.memberNames;

    const client = await getClient();
    try {
      await client.query("BEGIN");

      let code = "";
      let tripId: string | undefined;
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
        code = generateCode();
        const tripResult = await client.query<{ id: string }>(
          "INSERT INTO trips (name, trip_code) VALUES ($1, $2) ON CONFLICT (trip_code) DO NOTHING RETURNING id",
          [trimmedName, code]
        );
        tripId = tripResult.rows[0]?.id;
        if (tripId) break;
      }
      if (!tripId) throw new Error("Trip code attempts exhausted");

      for (const memberName of trimmedMembers) {
        await client.query(
          "INSERT INTO members (trip_id, name) VALUES ($1, $2)",
          [tripId, memberName]
        );
      }

      await client.query("COMMIT");
      revalidatePath('/expenses');
      return { ok: true, data: { code } };
    } catch (e) {
      await client.query("ROLLBACK");
      const errorMsg = e instanceof Error ? e.message : "Unknown error during trip creation";
      throw new Error(`Failed to create trip: ${errorMsg}`);
    } finally {
      client.release();
    }
  } catch (e) {
    return { ok: false, error: toActionError(e) };
  }
}

// Fix #5: Batch query for participants instead of N+1
export async function getTripByCode(code: string) {
  await enforceRateLimit("getTripByCode", 200, 60_000);

  // 無效格式直接當「搵唔到」，唔好 throw（保持友善 UX）
  const parsed = tripCodeSchema.safeParse(code);
  if (!parsed.success) return null;
  const validCode = parsed.data;

  const tripResult = await query(
    "SELECT id, name, trip_code FROM trips WHERE trip_code = $1",
    [validCode]
  );

  if (tripResult.rows.length === 0) return null;

  const trip = tripResult.rows[0] as { id: string; name: string; trip_code: string };

  const membersResult = await query(
    "SELECT id, name FROM members WHERE trip_id = $1 ORDER BY created_at",
    [trip.id]
  );

  const members = (membersResult.rows as Array<{ id: string; name: string }>).map(
    (m: { id: string; name: string }) => ({ id: m.id, name: m.name })
  );

  const expensesResult = await query(
    `SELECT
      e.id, e.title, e.category, e.note, to_char(e.date, 'YYYY-MM-DD') AS date,
      e.payer_member_id, e.total_amount_hkd_cents,
      e.original_currency, e.original_amount_cents,
      m.name as payer_name
    FROM expenses e
    JOIN members m ON e.payer_member_id = m.id
    WHERE e.trip_id = $1
    ORDER BY e.date DESC, e.created_at DESC`,
    [trip.id]
  );

  const expenseRows = expensesResult.rows as Array<{
    id: string;
    title: string;
    category: string | null;
    note: string | null;
    date: string; // to_char: avoids server-timezone shifts of DATE values
    payer_member_id: string;
    total_amount_hkd_cents: number;
    original_currency: string | null;
    original_amount_cents: number | null;
    payer_name: string;
  }>;

  // Batch query: 一次過撈所有 participants (#5)
  const expenseIds = expenseRows.map(e => e.id);
  let allParticipants: Array<{ expense_id: string; member_id: string; amount_cents: number | null }> = [];

  if (expenseIds.length > 0) {
    const participantsResult = await query(
      "SELECT expense_id, member_id, amount_cents FROM expense_participants WHERE expense_id = ANY($1)",
      [expenseIds]
    );
    allParticipants = participantsResult.rows as typeof allParticipants;
  }

  // Group by expense_id
  const participantsByExpense = new Map<string, typeof allParticipants>();
  for (const p of allParticipants) {
    const list = participantsByExpense.get(p.expense_id) || [];
    list.push(p);
    participantsByExpense.set(p.expense_id, list);
  }

  const expenses = expenseRows.map(expRow => {
    const rawParticipants = participantsByExpense.get(expRow.id) || [];
    const participants = rawParticipants.map(p => {
      if (p.amount_cents === null) {
        return p.member_id;
      }
      return {
        id: p.member_id,
        customAmount: p.amount_cents / 100,
      };
    });

    return {
      id: expRow.id,
      title: expRow.title,
      category: expRow.category,
      note: expRow.note,
      date: expRow.date,
      payerId: expRow.payer_member_id,
      payerName: expRow.payer_name,
      amountHKD: expRow.total_amount_hkd_cents / 100,
      participants,
      originalCurrency: expRow.original_currency,
      originalAmount: expRow.original_amount_cents ? expRow.original_amount_cents / 100 : null,
    };
  });

  return {
    id: trip.id,
    name: trip.name,
    code: trip.trip_code,
    members,
    expenses,
  };
}

const MAX_TRIP_EXPENSES = 2000;

export async function addExpense(payload: {
  code: string;
  title: string;
  category?: string;
  note?: string;
  date: string;
  payerId: string;
  participantIds: string[];
  amountHKD: number;
  originalCurrency?: string;
  originalAmount?: number;
  customSplits?: Record<string, string>;
}): Promise<ActionResult<void>> {
  try {
    await enforceRateLimit("mutate", 120, 60_000);
    const input = parseOrThrow(addExpenseSchema, payload);

    const client = await getClient();
    try {
      await client.query("BEGIN");

      const tripResult = await client.query<{ id: string }>(
        "SELECT id FROM trips WHERE trip_code = $1 FOR UPDATE",
        [input.code]
      );

      if (tripResult.rows.length === 0) throw new UserFacingError("搵唔到呢個旅程");

      const tripId = tripResult.rows[0].id;

      // 上面鎖住同一個旅程，避免同步新增時一齊通過上限檢查。
      const expenses = await client.query<{ count: number }>(
        "SELECT COUNT(*)::int AS count FROM expenses WHERE trip_id = $1",
        [tripId]
      );
      if (expenses.rows[0].count >= MAX_TRIP_EXPENSES) {
        throw new UserFacingError(`呢個旅程嘅記錄已經到上限（${MAX_TRIP_EXPENSES} 筆）`);
      }

      // 驗證付款人 + 分擔者都屬於呢個旅程（安全：防止跨 trip 注入 member id）
      const memberIds = Array.from(new Set([input.payerId, ...input.participantIds]));
      const memberCheck = await client.query<{ id: string }>(
        "SELECT id FROM members WHERE trip_id = $1 AND id = ANY($2)",
        [tripId, memberIds]
      );
      const validIds = new Set(memberCheck.rows.map((r) => r.id));
      if (
        !validIds.has(input.payerId) ||
        input.participantIds.some((id) => !validIds.has(id))
      ) {
        throw new UserFacingError("付款人或分擔者唔屬於呢個旅程");
      }

      const cents = Math.round(input.amountHKD * 100);
      const originalCents = input.originalAmount
        ? Math.round(input.originalAmount * 100)
        : cents;
      const currency = input.originalCurrency || 'HKD';

      const expenseResult = await client.query<{ id: string }>(
        `INSERT INTO expenses
          (trip_id, title, category, note, payer_member_id, total_amount_hkd_cents, date, original_currency, original_amount_cents)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          tripId,
          input.title,
          input.category ?? null,
          input.note ?? null,
          input.payerId,
          cents,
          input.date,
          currency,
          originalCents,
        ]
      );

      const expenseId = expenseResult.rows[0].id;

      for (const memberId of input.participantIds) {
        const customAmount = input.customSplits?.[memberId];
        const amountCents = customAmount
          ? Math.round(parseFloat(customAmount) * 100)
          : null; // null means equal split

        await client.query(
          "INSERT INTO expense_participants (expense_id, member_id, amount_cents) VALUES ($1, $2, $3)",
          [expenseId, memberId, amountCents]
        );
      }

      await client.query("COMMIT");
      revalidatePath('/expenses');
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toActionError(e) };
  }
}

// Fix #4: Added transaction and ownership check (consistent with updateExpense)
export async function deleteExpense(code: string, expenseId: string): Promise<ActionResult<void>> {
  try {
    await enforceRateLimit("mutate", 120, 60_000);
    const input = parseOrThrow(deleteExpenseSchema, { code, expenseId });

    const client = await getClient();
    try {
      await client.query("BEGIN");

      const tripResult = await client.query<{ id: string }>(
        "SELECT id FROM trips WHERE trip_code = $1",
        [input.code]
      );
      if (tripResult.rows.length === 0) {
        throw new UserFacingError("搵唔到呢個旅程");
      }
      const tripId = tripResult.rows[0].id;

      const expenseCheck = await client.query(
        "SELECT id FROM expenses WHERE id = $1 AND trip_id = $2",
        [input.expenseId, tripId]
      );
      if (expenseCheck.rows.length === 0) {
        throw new UserFacingError("搵唔到呢筆記錄");
      }

      await client.query(
        "DELETE FROM expenses WHERE id = $1 AND trip_id = $2",
        [input.expenseId, tripId]
      );

      await client.query("COMMIT");
      revalidatePath('/expenses');
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toActionError(e) };
  }
}

export async function renameTrip(code: string, newName: string): Promise<ActionResult<void>> {
  try {
    await enforceRateLimit("mutate", 120, 60_000);
    const input = parseOrThrow(renameTripSchema, { code, newName });
    const trimmed = input.newName;

    const client = await getClient();
    try {
      const result = await client.query(
        "UPDATE trips SET name = $1 WHERE trip_code = $2",
        [trimmed, input.code]
      );
      if (result.rowCount === 0) {
        throw new UserFacingError("搵唔到呢個旅程");
      }
      revalidatePath('/expenses');
    } finally {
      client.release();
    }
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toActionError(e) };
  }
}

export async function updateExpense(payload: {
  code: string;
  expenseId: string;
  title: string;
  category?: string;
  note?: string;
  date: string;
  payerId: string;
  participantIds: string[];
  amountHKD: number;
  originalCurrency?: string;
  originalAmount?: number;
  customSplits?: Record<string, string>;
}): Promise<ActionResult<void>> {
  try {
    await enforceRateLimit("mutate", 120, 60_000);
    const input = parseOrThrow(updateExpenseSchema, payload);

    const client = await getClient();
    try {
      await client.query("BEGIN");

      // 1. 驗證 trip 存在
      const tripResult = await client.query<{ id: string }>(
        "SELECT id FROM trips WHERE trip_code = $1",
        [input.code]
      );
      if (tripResult.rows.length === 0) {
        throw new UserFacingError("搵唔到呢個旅程");
      }
      const tripId = tripResult.rows[0].id;

      // 2. 驗證 expense 屬於此 trip
      const expenseCheck = await client.query(
        "SELECT id FROM expenses WHERE id = $1 AND trip_id = $2",
        [input.expenseId, tripId]
      );
      if (expenseCheck.rows.length === 0) {
        throw new UserFacingError("搵唔到呢筆記錄");
      }

      // 2b. 驗證付款人 + 分擔者都屬於呢個旅程（安全：防止跨 trip 注入 member id）
      const memberIds = Array.from(new Set([input.payerId, ...input.participantIds]));
      const memberCheck = await client.query<{ id: string }>(
        "SELECT id FROM members WHERE trip_id = $1 AND id = ANY($2)",
        [tripId, memberIds]
      );
      const validIds = new Set(memberCheck.rows.map((r) => r.id));
      if (
        !validIds.has(input.payerId) ||
        input.participantIds.some((id) => !validIds.has(id))
      ) {
        throw new UserFacingError("付款人或分擔者唔屬於呢個旅程");
      }

      // 3. 更新 expenses 表
      const cents = Math.round(input.amountHKD * 100);
      const originalCents = input.originalAmount
        ? Math.round(input.originalAmount * 100)
        : cents;
      const currency = input.originalCurrency || 'HKD';

      await client.query(
        `UPDATE expenses
         SET title = $1,
             category = $2,
             note = $3,
             payer_member_id = $4,
             total_amount_hkd_cents = $5,
             date = $6,
             original_currency = $7,
             original_amount_cents = $8,
             updated_at = NOW()
         WHERE id = $9`,
        [
          input.title,
          input.category ?? null,
          input.note ?? null,
          input.payerId,
          cents,
          input.date,
          currency,
          originalCents,
          input.expenseId,
        ]
      );

      // 4. 刪除舊的參與者記錄
      await client.query(
        "DELETE FROM expense_participants WHERE expense_id = $1",
        [input.expenseId]
      );

      // 5. 插入新的參與者記錄
      for (const memberId of input.participantIds) {
        const customAmount = input.customSplits?.[memberId];
        const amountCents = customAmount
          ? Math.round(parseFloat(customAmount) * 100)
          : null; // null 表示平均分擔

        await client.query(
          "INSERT INTO expense_participants (expense_id, member_id, amount_cents) VALUES ($1, $2, $3)",
          [input.expenseId, memberId, amountCents]
        );
      }

      await client.query("COMMIT");
      revalidatePath('/expenses');
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toActionError(e) };
  }
}

type TripClient = Awaited<ReturnType<typeof getClient>>;
type LockedTrip = { id: string; name: string };
type TripMember = { id: string; name: string };

async function mutateTrip<T extends { code: string }, R>(
  parse: () => T,
  change: (client: TripClient, trip: LockedTrip, input: T) => Promise<R>,
): Promise<ActionResult<R>> {
  try {
    await enforceRateLimit("mutate", 120, 60_000);
    const input = parse();
    const client = await getClient();
    let data: R;
    try {
      await client.query("BEGIN");
      // Serialize membership limits, duplicate checks and code changes per trip.
      const { rows: [trip] } = await client.query<LockedTrip>(
        "SELECT id, name FROM trips WHERE trip_code = $1 FOR UPDATE", [input.code],
      );
      if (!trip) throw new UserFacingError("搵唔到呢個旅程");
      data = await change(client, trip, input);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    revalidatePath("/expenses");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

async function tripMembers(client: TripClient, tripId: string, memberId?: string) {
  // Lock before checking references so a new participant cannot cascade away.
  const { rows } = await client.query<TripMember>(
    "SELECT id, name FROM members WHERE trip_id = $1 FOR UPDATE", [tripId],
  );
  if (memberId && !rows.some(m => m.id === memberId)) {
    throw new UserFacingError("搵唔到呢位成員");
  }
  return rows;
}

function checkMemberName(members: TripMember[], name: string, exceptId?: string) {
  if (members.some(m => m.id !== exceptId && m.name.trim().toLowerCase() === name.toLowerCase())) {
    throw new UserFacingError("已經有同名成員");
  }
}

export async function addMember(code: string, name: string) {
  return mutateTrip(() => parseOrThrow(addMemberSchema, { code, name }), async (client, trip, input) => {
    const members = await tripMembers(client, trip.id);
    if (members.length >= 50) throw new UserFacingError("成員數目已經到上限");
    checkMemberName(members, input.name);
    const { rows } = await client.query<TripMember>(
      "INSERT INTO members (trip_id, name) VALUES ($1, $2) RETURNING id, name", [trip.id, input.name],
    );
    return rows[0];
  });
}

export async function renameMember(code: string, memberId: string, newName: string) {
  return mutateTrip(
    () => parseOrThrow(renameMemberSchema, { code, memberId, newName }),
    async (client, trip, input) => {
      const members = await tripMembers(client, trip.id, input.memberId);
      checkMemberName(members, input.newName, input.memberId);
      await client.query("UPDATE members SET name = $1 WHERE id = $2 AND trip_id = $3",
        [input.newName, input.memberId, trip.id]);
    },
  );
}

export async function deleteMember(code: string, memberId: string) {
  return mutateTrip(
    () => parseOrThrow(deleteMemberSchema, { code, memberId }),
    async (client, trip, input) => {
      const members = await tripMembers(client, trip.id, input.memberId);
      const { rows } = await client.query<{ used: boolean }>(
        `SELECT EXISTS (SELECT 1 FROM expenses WHERE payer_member_id = $1)
             OR EXISTS (SELECT 1 FROM expense_participants WHERE member_id = $1) AS used`,
        [input.memberId],
      );
      if (rows[0].used) throw new UserFacingError("呢位成員有記錄，唔可以刪除");
      if (members.length === 1) throw new UserFacingError("旅程最少要有一位成員");
      await client.query("DELETE FROM members WHERE id = $1 AND trip_id = $2", [input.memberId, trip.id]);
    },
  );
}

export async function regenerateTripCode(code: string) {
  return mutateTrip(() => ({ code: parseOrThrow(tripCodeSchema, code) }), async (client, trip, input) => {
    await client.query("SAVEPOINT rotate_code");
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const next = generateCode();
      if (next === input.code) continue;
      try {
        await client.query("UPDATE trips SET trip_code = $1, updated_at = now() WHERE id = $2", [next, trip.id]);
        return next;
      } catch (error) {
        if ((error as { code?: string })?.code !== "23505") throw error;
        // PostgreSQL aborts the transaction on a unique violation until rollback.
        await client.query("ROLLBACK TO SAVEPOINT rotate_code");
      }
    }
    throw new Error("Trip code attempts exhausted");
  });
}

export async function deleteTrip(code: string, confirmName: string) {
  return mutateTrip(
    () => parseOrThrow(deleteTripSchema, { code, confirmName }),
    async (client, trip, input) => {
      if (input.confirmName !== trip.name) throw new UserFacingError("旅程名稱唔啱，冇刪除");
      await client.query("DELETE FROM trips WHERE id = $1", [trip.id]);
    },
  );
}
