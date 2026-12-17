// 記錄「名」：用戶可以自己改（例如「一蘭拉麵」），留空就用類別名。
// DB 嘅 title 欄一向存類別中文名，所以等於類別名嘅 title 當作「冇自訂名」。
import { CATEGORIES, findCategory } from "@/app/expenses/constants";

const FALLBACK_LABEL = "其他";
const ENGLISH_CATEGORY_LABELS = ["Dining", "Transport", "Hotel", "Shopping", "Activity", "Other"];
const DEFAULT_TITLES = new Set<string>([
  ...CATEGORIES.map(c => c.label),
  ...ENGLISH_CATEGORY_LABELS,
]);

/** 要存入 DB 嘅 title：有打名就用個名，冇就用類別名。 */
export function resolveTitle(name: string, categoryId: string): string {
  const trimmed = name.trim();
  return trimmed || (findCategory(categoryId)?.label ?? FALLBACK_LABEL);
}

/** 編輯時填入「名」欄嘅值：舊記錄嘅類別名當作冇自訂名。 */
export function customTitleOf(title: string | null | undefined): string {
  const trimmed = (title ?? "").trim();
  return DEFAULT_TITLES.has(trimmed) ? "" : trimmed;
}

/** 記錄列表顯示：有自訂名就顯示個名，冇就顯示已翻譯嘅類別名。 */
export function displayTitle(title: string | null | undefined, categoryLabel: string): string {
  return customTitleOf(title) || categoryLabel;
}
