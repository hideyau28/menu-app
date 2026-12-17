# Session Handoff — 2026-11-22

## Next
- 用戶用 iPhone 試「記錄名」：撳類別彈「叫咩名？」框（確定／跳過），有名顯示喺類別下面、記錄列表同 Excel（2026-12-17 commit 086d835 上 production；本地 375×667 日頭模式已驗收，夜晚模式同真 iPhone 鍵盤未試）
- 用戶用 iPhone 試自動日夜模式同首頁「收到旅程碼？」卡（2026-12-13 已上 production）
- `npm run lint` 有 1 個舊錯：`ThemeContext.tsx:20` set-state-in-effect（12-13 日夜模式留低，未修）
- 上載單據：未做；要資料庫、儲存位（如 Vercel Blob）、私隱（有旅程碼就睇到）三條紅線；12-17 Claude 建議遲啲先做，用戶未決定
- 用戶自己做（可選）：Neon 用量警報；App Store、私隱政策頁、自訂網域遲啲先
## 目標
Server 端驗證自訂分帳總和，擋住直接 call server action 存入對唔上數嘅資料。

## 已完成
- Plan：`~/.claude/plans/pasted-content-id-2d99-server-streamed-breeze.md`
- TDD：先加 test 見 1–4 號 fail，再改 code，全部 pass。
- Commit `ae5b90b fix: validate custom split totals on server`（`validation.ts` 加 `checkCustomSplits` superRefine，套落 add/update schema）。
- 規則（用戶確認）：HKD 比較、誤差 ≤ $1 同前端一致、每人要 > 0、key 要同 participantIds 完全一樣。
- `npm test`（38 pass）、`npx tsc --noEmit`、`npm run lint` 全綠。
- 查證：前端剔走分擔者時，`page.tsx:257-267` 嘅 useEffect 會清走多餘 key，正常 UI 唔會撞新規則。

## 未完成
- 本地手動測試（要本地 DB）。
- Push。
- 上一個 session 留低：新 session 讀呢份文件接手，睇下接唔接得順。

## 下一步第一個動作
喺項目根目錄跑 `npm run dev`，開一個旅程，用自訂分帳 60/40 新增一筆，再編輯同一筆，兩次都要成功。

## 改過嘅檔案
- `src/lib/validation.ts`（已 commit）
- `src/lib/__tests__/validation.test.ts`（已 commit）
- `SESSION-HANDOFF.md`（呢份）

## 未 commit 嘅改動
- 只有 `SESSION-HANDOFF.md`。

## 要注意嘅陷阱
- 錢紅線：`actions.ts` 嘅 `Math.round(x*100)`、`page.tsx` 嘅 balances/settlements、`toFixed(1)` 全部冇掂，之後都唔好掂。
- 已存在嘅壞資料冇修；編輯呢啲舊紀錄要符合新規則先存到（前端 `:650-655` 會先叫用戶補填）。
- 用戶要求：每步俾 output 睇、未批准唔 commit、唔 push。
- `## Next` heading 要保留，NEKO 靠佢搵下一步。
