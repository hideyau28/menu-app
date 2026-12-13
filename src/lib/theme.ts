export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "tripUtility_theme";
export const THEME_COLORS: Record<Theme, string> = {
  dark: "#05060a",
  light: "#f6f7fb",
};

export function parseTheme(raw: unknown): Theme {
  return raw === "light" ? "light" : "dark";
}
