import { expect, it, vi } from "vitest";
import Home from "@/app/page";
import { redirect } from "next/navigation";

const get = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ get }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

it.each([
  ["ab12", "/expenses?code=ab12"],
  ["A123456789012345", "/expenses?code=A123456789012345"],
  ["AAA", "/expenses"],
  ["A1234567890123456", "/expenses"],
  ["abcd&other=1", "/expenses"],
])("validates the last trip cookie %s", async (value, destination) => {
  get.mockReturnValue({ value });
  await Home();
  expect(redirect).toHaveBeenLastCalledWith(destination);
});
