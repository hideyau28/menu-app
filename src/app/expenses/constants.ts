// 支出類別、幣種、頭像顏色等常數 + 純顯示 helper（由 page.tsx 抽出）

export const CATEGORIES = [
  { id: "dining" as const, label: "餐飲", icon: "🍽️" },
  { id: "transport" as const, label: "交通", icon: "🚗" },
  { id: "hotel" as const, label: "住宿", icon: "🏨" },
  { id: "shopping" as const, label: "購物", icon: "🛍️" },
  { id: "activity" as const, label: "活動", icon: "🎡" },
  { id: "other" as const, label: "其他", icon: "📝" },
];

export const SETTLEMENT_CATEGORY = { id: "settlement" as const, label: "還款", icon: "💸" };

export function findCategory(id?: string | null) {
  return id === SETTLEMENT_CATEGORY.id ? SETTLEMENT_CATEGORY : CATEGORIES.find(c => c.id === id);
}

export const CATEGORY_COLORS: Record<string, string> = {
  settlement: '#94a3b8',
  dining: '#3b82f6',    // blue
  transport: '#f97316', // orange
  hotel: '#a855f7',     // purple
  shopping: '#ec4899',  // pink
  activity: '#10b981',  // green
  other: '#6b7280',     // gray
};

export const CURRENCIES = [
  { code: 'HKD', label: 'HKD 港幣', flag: '🇭🇰' },
  { code: 'JPY', label: 'JPY', flag: '🇯🇵' },
  { code: 'USD', label: 'USD', flag: '🇺🇸' },
  { code: 'CNY', label: 'CNY', flag: '🇨🇳' },
  { code: 'EUR', label: 'EUR', flag: '🇪🇺' },
  { code: 'GBP', label: 'GBP', flag: '🇬🇧' },
  { code: 'CAD', label: 'CAD', flag: '🇨🇦' },
  { code: 'KRW', label: 'KRW', flag: '🇰🇷' },
  { code: 'TWD', label: 'TWD', flag: '🇹🇼' },
  { code: 'THB', label: 'THB', flag: '🇹🇭' },
  { code: 'AUD', label: 'AUD', flag: '🇦🇺' },
  { code: 'OTHER', label: '其他幣種...', flag: '🌍' },
] as const;

export const AVATAR_COLORS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // purple
  '#14b8a6', // teal
  '#f97316', // orange
  '#06b6d4', // cyan
];

export const getAvatarColor = (index: number) => {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
};

// WCAG relative luminance for the six-digit hex avatar palette.
export function getAvatarTextColor(background: string) {
  const [r, g, b] = [1, 3, 5].map(start => {
    const channel = parseInt(background.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const blackContrast = (luminance + 0.05) / 0.05;
  const whiteContrast = 1.05 / (luminance + 0.05);
  return blackContrast >= whiteContrast ? "#000" : "#fff";
}

export function avatarStyle(index: number) {
  const backgroundColor = getAvatarColor(index);
  return { backgroundColor, color: getAvatarTextColor(backgroundColor) };
}

const toastSurface = { background: 'var(--color-elevated-ink)', color: 'var(--color-cloud-white)' };
export const TOAST_STYLE = {
  success: { ...toastSurface, borderLeft: '4px solid #10b981' },
  error: { ...toastSurface, borderLeft: '4px solid #f87171' },
} as const;

export const TOAST_DURATION = { success: 2000, error: 6000 } as const;

export const MEMBER_NAME_EXAMPLES = ['阿明', 'Alex', '阿May', '小強', '阿珍', '阿東', 'Kelly', '阿傑'];

export const getAvatarText = (name: string) => {
  const [first, second] = name;
  if (!first) return "?";
  if (second && "阿小老大".includes(first)) return second;
  return /\p{Script=Latin}/u.test(first) ? first.toUpperCase() : first;
};

const ZERO_DECIMAL_CURRENCIES = new Set(["JPY", "KRW", "TWD", "VND", "IDR"]);

export function formatOriginalAmount(amount: number, currency: string): string {
  return amount.toFixed(ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 0 : 2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
