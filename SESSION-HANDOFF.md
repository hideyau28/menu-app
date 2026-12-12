# Session Handoff — 2026-11-22

## Next
- iPhone Safari 實機試 a8f0a38：「你係邊位」、記 JPY 後貨幣保留、匯率自動攞、首屏睇唔睇到「記低呢筆」、鍵盤有冇遮、記錄還款
- 實機有問題就開 UI 第四批修；Fable review 未做嘅：原幣自訂分帳、部分還款、旅程共用匯率（要批 money logic）
- 用戶自己做：Vercel Firewall rate limit、Neon 用量警報、確認 `.env.example` git 歷史嗰行係 placeholder
- 另開 task：收緊 `splitValue`（`parseFloat("60abc")` 照過、冇上限）；BalancesSection 已平門檻 0.005 對 ±0.01 唔一致
- App Store、私隱政策頁、自訂網域：用戶 2026-12-12 話遲啲先，暫時唔做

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
