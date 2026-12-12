import { expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ query }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), info: vi.fn() } }));

it.each([200, 503])("only returns health status for HTTP %i", async (status) => {
  query.mockReset();
  if (status === 503) query.mockRejectedValue(new Error("private DB error"));
  const response = await GET();
  expect(query).toHaveBeenCalledWith("SELECT 1");
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ status: status === 200 ? "ok" : "error" });
});
