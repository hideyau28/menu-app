import { Moon, Sun } from "lucide-react";
import { useTranslation } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const label = theme === "dark" ? t.switchToLight : t.switchToDark;
  const Icon = theme === "dark" ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 text-route-cyan transition-colors hover:border-route-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
