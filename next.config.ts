import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/expenses",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  turbopack: {
    // 鎖定 workspace root，避免被上層 stray lockfile（~/pnpm-lock.yaml）誤判
    root: process.cwd(),
  },
};

// PWA：暫用 manifest-only（「加到主畫面」靠 public/manifest.json 已經 work）。
// 真・offline service worker 留待：(1) 有 sync 基建，(2) serwist + Turbopack 穩定 後先加，
// 避免 ship 一個驗證唔到、可能 serve 過期內容嘅 SW。
export default nextConfig;
