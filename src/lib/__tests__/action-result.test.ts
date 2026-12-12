import { expect, it, vi } from "vitest";
import { UserFacingError, toActionError, unwrap } from "../action-result";
import { logger } from "../logger";

it("only exposes user-facing errors and logs unexpected failures", () => {
  const log = vi.spyOn(logger, "error").mockImplementation(() => {});
  try {
    expect(toActionError(new UserFacingError("搵唔到呢筆記錄"))).toBe("搵唔到呢筆記錄");
    const failure = new Error("private detail");
    expect(toActionError(failure)).toBe("出咗啲問題，請再試一次");
    expect(log).toHaveBeenCalledWith(failure);
    expect(toActionError(null)).toBe("出咗啲問題，請再試一次");
  } finally {
    log.mockRestore();
  }
});

it("unwrap returns data or throws the toast message", () => {
  expect(unwrap({ ok: true, data: 0 })).toBe(0);
  expect(() => unwrap({ ok: false, error: "請輸入旅程名稱" })).toThrow("請輸入旅程名稱");
});

it("logs unexpected errors on the production server", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const { toActionError } = await import("../action-result");
    const failure = new Error("server detail");
    expect(toActionError(failure)).toBe("出咗啲問題，請再試一次");
    expect(log).toHaveBeenCalledWith(failure);
  } finally {
    log.mockRestore();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
