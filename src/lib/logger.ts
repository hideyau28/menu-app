// 簡單 logger：production 唔好喺 client console 嘈，server 保留日誌。
// P3 可以喺呢度接 Sentry / monitoring（commercial-grade error tracking）。
const enabled = typeof window === "undefined" || process.env.NODE_ENV !== "production";

export const logger = {
  error(...args: unknown[]) {
    if (enabled) console.error(...args);
    // TODO(P3): forward to Sentry / monitoring in production
  },
  warn(...args: unknown[]) {
    if (enabled) console.warn(...args);
  },
  info(...args: unknown[]) {
    if (enabled) console.info(...args);
  },
};
