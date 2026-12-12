import { logger } from "./logger";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export class UserFacingError extends Error {}

export function toActionError(e: unknown): string {
  if (e instanceof UserFacingError) return e.message;
  logger.error(e);
  return "出咗啲問題，請再試一次";
}

export function unwrap<T>(r: ActionResult<T>): T {
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
