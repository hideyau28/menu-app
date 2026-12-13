"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { makeOverride, nextSwitchAt, resolveTheme, THEME_COLORS, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Start with the server's value so hydration matches; the pre-paint script has
  // already set <html data-theme>, which the first layout effect adopts before paint.
  const [theme, setTheme] = useState<Theme>("dark");
  const adopted = useRef(false);
  const unsavedOverride = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!adopted.current) {
      adopted.current = true;
      const initial: Theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      if (initial !== theme) {
        setTheme(initial);
        return;
      }
    }
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not(#initial-theme-color)');
    if (meta) {
      meta.content = THEME_COLORS[theme];
      document.getElementById("initial-theme-color")?.remove();
    }
  }, [theme]);

  useEffect(() => {
    let timer: number;

    function syncTheme() {
      window.clearTimeout(timer);
      const now = new Date();
      let raw = unsavedOverride.current;
      if (!raw) {
        try {
          raw = localStorage.getItem(THEME_STORAGE_KEY);
        } catch {
          // Storage is unavailable. Use the local clock.
          raw = null;
        }
      }
      setTheme(resolveTheme(raw, now));
      timer = window.setTimeout(syncTheme, nextSwitchAt(now) - now.getTime());
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") syncTheme();
    }

    syncTheme();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    const raw = makeOverride(next, new Date());
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, raw);
      unsavedOverride.current = null;
    } catch {
      // Keep the same expiry in this tab even if storage is blocked.
      unsavedOverride.current = raw;
    }
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
