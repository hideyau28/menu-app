import { expect, it } from "vitest";
import { parseTheme, THEME_STORAGE_KEY } from "../theme";

it("restores light mode when explicitly selected", () => {
  expect(parseTheme("light")).toBe("light");
});

it.each(["dark", null, undefined, "", "LIGHT", 1])("defaults to dark for %j", (raw) => {
  expect(parseTheme(raw)).toBe("dark");
});

it("keeps the device theme preference under its own key", () => {
  expect(THEME_STORAGE_KEY).toBe("tripUtility_theme");
});
