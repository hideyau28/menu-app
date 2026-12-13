import { afterEach, describe, expect, it, vi } from "vitest";
import {
  autoTheme,
  makeOverride,
  nextSwitchAt,
  parseOverride,
  resolveTheme,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  themeInitScript,
} from "../theme";

const at = (hour: number, minute = 0) => new Date(2026, 11, 13, hour, minute);
const until = at(19).getTime();
const darkOverride = JSON.stringify({ theme: "dark", until });

it("keeps the device theme preference under its own key", () => {
  expect(THEME_STORAGE_KEY).toBe("tripUtility_theme");
});

it.each([
  [6, 59, "dark"],
  [7, 0, "light"],
  [18, 59, "light"],
  [19, 0, "dark"],
] as const)("at %i:%i local time the automatic theme is %s", (hour, minute, expected) => {
  expect(autoTheme(at(hour, minute))).toBe(expected);
});

it.each([
  [6, at(7)],
  [7, at(19)],
  [12, at(19)],
  [19, new Date(2026, 11, 14, 7)],
  [20, new Date(2026, 11, 14, 7)],
] as const)("finds the next local switch strictly after %i:00", (hour, expected) => {
  expect(nextSwitchAt(at(hour))).toBe(expected.getTime());
});

it.each([
  null, "light", "dark", "{", "null", "[]", "{}", '"light"',
  '{"theme":"dark"}', '{"theme":"light","until":"123"}',
  '{"theme":"blue","until":123}', '{"theme":"dark","until":1e999}',
])("ignores legacy or invalid storage %j", (raw) => {
  expect(parseOverride(raw)).toBeNull();
});

it("honours a manual choice only before its expiry", () => {
  expect(resolveTheme(darkOverride, at(10))).toBe("dark");
  const morning = JSON.stringify({ theme: "dark", until: at(7).getTime() });
  expect(resolveTheme(morning, at(7))).toBe("light");
  expect(resolveTheme(morning, at(10))).toBe("light");
});

it("round-trips a manual choice with the next switch as its expiry", () => {
  const raw = makeOverride("light", at(21));
  expect(parseOverride(raw)).toEqual({ theme: "light", until: new Date(2026, 11, 14, 7).getTime() });
  expect(resolveTheme(raw, at(22))).toBe("light");
});

describe("pre-paint theme", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [10, null, "light"],
    [22, null, "dark"],
    [10, darkOverride, "dark"],
    [10, new Error("storage unavailable"), "light"],
    [10, "dark", "light"],
    [10, "{", "light"],
    [10, '{"theme":"dark","until":"9999999999999"}', "light"],
    [7, JSON.stringify({ theme: "dark", until: at(7).getTime() }), "light"],
  ] as const)("matches the runtime at %i:00 with %j", (hour, raw, expected) => {
    const now = at(hour);
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const storage = {
      getItem(key: string) {
        if (raw instanceof Error) throw raw;
        return key === THEME_STORAGE_KEY ? raw : null;
      },
    };
    const document = {
      documentElement: { dataset: { theme: "" } },
      createElement: () => ({}),
      head: { prepend: vi.fn() },
    };

    new Function("localStorage", "document", themeInitScript())(storage, document);

    expect(document.documentElement.dataset.theme).toBe(expected);
    expect(resolveTheme(raw instanceof Error ? null : raw, now)).toBe(expected);
    if (expected === "light") {
      expect(document.head.prepend).toHaveBeenCalledWith({
        name: "theme-color", id: "initial-theme-color", content: THEME_COLORS.light,
      });
    } else {
      expect(document.head.prepend).not.toHaveBeenCalled();
    }
  });
});
