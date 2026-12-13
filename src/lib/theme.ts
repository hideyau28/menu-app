export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "tripUtility_theme";
export const THEME_COLORS: Record<Theme, string> = {
  dark: "#05060a",
  light: "#f6f7fb",
};
export const LIGHT_START_HOUR = 7;
export const DARK_START_HOUR = 19;

export function autoTheme(now: Date): Theme {
  const hour = now.getHours();
  return hour >= LIGHT_START_HOUR && hour < DARK_START_HOUR ? "light" : "dark";
}

export function nextSwitchAt(now: Date): number {
  const next = new Date(now);
  const hour = now.getHours();
  if (hour < LIGHT_START_HOUR) return next.setHours(LIGHT_START_HOUR, 0, 0, 0);
  if (hour < DARK_START_HOUR) return next.setHours(DARK_START_HOUR, 0, 0, 0);
  // Advance by local calendar day so daylight saving changes don't shift 07:00.
  return next.setHours(24 + LIGHT_START_HOUR, 0, 0, 0);
}

export function parseOverride(raw: string | null): { theme: Theme; until: number } | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if ((value?.theme === "light" || value?.theme === "dark") && Number.isSafeInteger(value.until)) {
      return { theme: value.theme, until: value.until };
    }
  } catch {
    // Legacy plain strings and malformed JSON both mean automatic mode.
    return null;
  }
  return null;
}

export function resolveTheme(raw: string | null, now: Date): Theme {
  const override = parseOverride(raw);
  return override && now.getTime() < override.until ? override.theme : autoTheme(now);
}

export function makeOverride(theme: Theme, now: Date): string {
  return JSON.stringify({ theme, until: nextSwitchAt(now) });
}

// Mirror resolveTheme before hydration, leaving Next's original meta tag intact.
export function themeInitScript(): string {
  return `(() => {
    const now = new Date();
    const hour = now.getHours();
    let theme = hour >= ${LIGHT_START_HOUR} && hour < ${DARK_START_HOUR} ? "light" : "dark";
    try {
      const value = JSON.parse(localStorage.getItem("${THEME_STORAGE_KEY}"));
      if ((value?.theme === "light" || value?.theme === "dark") &&
          Number.isSafeInteger(value.until) && now.getTime() < value.until) {
        theme = value.theme;
      }
    } catch {}
    document.documentElement.dataset.theme = theme;
    if (theme === "light") {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.id = "initial-theme-color";
      meta.content = "${THEME_COLORS.light}";
      document.head.prepend(meta);
    }
  })();`;
}
