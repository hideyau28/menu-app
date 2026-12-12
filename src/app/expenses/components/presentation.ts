import { UserFacingError, type ActionResult } from "@/lib/action-result";

export function unwrapForDisplay<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

export function actionMessage(error: unknown, offline: string, fallback: string) {
  if (error instanceof UserFacingError) return error.message;
  if (error instanceof TypeError || (error instanceof Error &&
    /network|failed to fetch|fetch failed|load failed|internet connection/i.test(error.message))) {
    return offline;
  }
  return fallback;
}

export function hasDuplicateNames(names: string[]) {
  const normalized = names.map(name => name.trim().toLowerCase()).filter(Boolean);
  return new Set(normalized).size !== normalized.length;
}

export function rolloverDate(date: string, previous: string, today: string, editing: boolean) {
  return !editing && date === previous ? today : date;
}
