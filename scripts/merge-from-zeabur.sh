#!/usr/bin/env bash
# 將 Zeabur 舊 DB 嘅旅程「合併」入 Neon：只新增，唔刪、唔改 Neon 現有資料。
# （唔好用 migrate-from-zeabur.sh：佢用 pg_dump --clean，會 DROP 晒 Neon 啲 table。）
#
# 用法（喺自己 terminal 跑，唔好將連線字串貼入對話）：
#   ZEABUR_DATABASE_URL='postgresql://...' DATABASE_URL='postgresql://...neon.tech/...' \
#     ./scripts/merge-from-zeabur.sh            # 預設 dry run：做晒但最後 ROLLBACK，只睇數
#   COMMIT=1 ZEABUR_DATABASE_URL=... DATABASE_URL=... ./scripts/merge-from-zeabur.sh   # 真係寫入
#   可選：CHECK_TRIP_CODE=<旅程碼> 會喺最後印出嗰個旅程嘅成員／支出數（唔好將真旅程碼寫入 repo）
#
# 注意（2026-12-12 已用過一次，Zeabur → Neon 已完成）：
#   - 兩邊都有嘅旅程，子資料係「聯集」：Neon 刪咗嘅支出／分擔者會由 Zeabur 復活。只適合 Neon 未有嗰啲旅程。
#   - 付款人唔屬於同一旅程嘅支出會被跳過（唔會列印）。
#
# 步驟：
#   1. 備份 Neon 4 個 table 做 CSV（放喺 ~/menu-app-backups/<時間>/，唔入 repo）
#   2. 由 Zeabur 匯出 4 個 table 做 CSV
#   3. 喺 Neon 一個 transaction 入面：載入 temp table → INSERT ... ON CONFLICT DO NOTHING
#      → 印出前後數目 → dry run 就 ROLLBACK，COMMIT=1 先 COMMIT
set -euo pipefail

if [[ -z "${ZEABUR_DATABASE_URL:-}" || -z "${DATABASE_URL:-}" ]]; then
  echo "要設定 ZEABUR_DATABASE_URL 同 DATABASE_URL" >&2
  exit 1
fi

COMMIT_FLAG="false"
[[ "${COMMIT:-0}" == "1" ]] && COMMIT_FLAG="true"

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$HOME/menu-app-backups/$STAMP"
WORK_DIR="$(mktemp -d -t menu-app-merge.XXXXXX)"
trap 'rm -rf "$WORK_DIR"' EXIT
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

TABLES=(trips members expenses expense_participants)

echo "== 1. 備份 Neon → $BACKUP_DIR"
for t in "${TABLES[@]}"; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q \
    -c "\\copy (SELECT * FROM $t) TO '$BACKUP_DIR/$t.csv' WITH CSV HEADER"
done
ls -l "$BACKUP_DIR"

# Zeabur 可能未跑過 migration 001/002：欄位唔存在就用 migration 本身嘅預設值
has_col() {
  psql "$ZEABUR_DATABASE_URL" -tAc \
    "SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='$1' AND column_name='$2'"
}
if [[ "$(has_col expenses original_currency)" == "1" ]]; then
  ORIG_COLS="original_currency, original_amount_cents"
else
  echo "   Zeabur 冇 original_currency：照 migration 001 填 HKD + total_amount_hkd_cents"
  ORIG_COLS="'HKD' AS original_currency, total_amount_hkd_cents AS original_amount_cents"
fi
if [[ "$(has_col expense_participants amount_cents)" == "1" ]]; then
  SPLIT_COL="amount_cents"
else
  echo "   Zeabur 冇 amount_cents：照 migration 002 當平均分（NULL）"
  SPLIT_COL="NULL::integer AS amount_cents"
fi

echo "== 2. 由 Zeabur 匯出"
psql "$ZEABUR_DATABASE_URL" -v ON_ERROR_STOP=1 -q <<SQL
\\copy (SELECT id, name, trip_code, created_at, updated_at FROM trips) TO '$WORK_DIR/trips.csv' WITH CSV
\\copy (SELECT id, trip_id, name, created_at FROM members) TO '$WORK_DIR/members.csv' WITH CSV
\\copy (SELECT id, trip_id, title, category, note, payer_member_id, total_amount_hkd_cents, date, created_at, updated_at, $ORIG_COLS FROM expenses) TO '$WORK_DIR/expenses.csv' WITH CSV
\\copy (SELECT expense_id, member_id, $SPLIT_COL FROM expense_participants) TO '$WORK_DIR/expense_participants.csv' WITH CSV
SQL
wc -l "$WORK_DIR"/*.csv

echo "== 3. 合併入 Neon（commit=${COMMIT_FLAG}）"
CHECK_ARGS=()
[[ -n "${CHECK_TRIP_CODE:-}" ]] && CHECK_ARGS=(-v check_code="$CHECK_TRIP_CODE")
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v commit="$COMMIT_FLAG" ${CHECK_ARGS[@]+"${CHECK_ARGS[@]}"} <<SQL
BEGIN;

CREATE TEMP TABLE z_trips (id uuid, name text, trip_code text, created_at timestamptz, updated_at timestamptz) ON COMMIT DROP;
CREATE TEMP TABLE z_members (id uuid, trip_id uuid, name text, created_at timestamptz) ON COMMIT DROP;
CREATE TEMP TABLE z_expenses (id uuid, trip_id uuid, title text, category text, note text, payer_member_id uuid,
  total_amount_hkd_cents integer, date date, created_at timestamptz, updated_at timestamptz,
  original_currency text, original_amount_cents integer) ON COMMIT DROP;
CREATE TEMP TABLE z_participants (expense_id uuid, member_id uuid, amount_cents integer) ON COMMIT DROP;

\\copy z_trips FROM '$WORK_DIR/trips.csv' WITH CSV
\\copy z_members FROM '$WORK_DIR/members.csv' WITH CSV
\\copy z_expenses FROM '$WORK_DIR/expenses.csv' WITH CSV
\\copy z_participants FROM '$WORK_DIR/expense_participants.csv' WITH CSV

\\echo '-- 合併前 Neon 數目'
SELECT (SELECT count(*) FROM trips) trips, (SELECT count(*) FROM members) members,
       (SELECT count(*) FROM expenses) expenses, (SELECT count(*) FROM expense_participants) participants;

\\echo '-- 旅程碼撞咗但 id 唔同（會跳過，要人手處理）'
SELECT z.trip_code, z.name AS zeabur_name, t.name AS neon_name
FROM z_trips z JOIN trips t ON t.trip_code = z.trip_code AND t.id <> z.id;

INSERT INTO trips (id, name, trip_code, created_at, updated_at)
SELECT id, name, trip_code, created_at, updated_at FROM z_trips
ON CONFLICT DO NOTHING;

-- 只搬屬於「Neon 入面同一個 trip id」嘅子資料
INSERT INTO members (id, trip_id, name, created_at)
SELECT z.id, z.trip_id, z.name, z.created_at FROM z_members z
WHERE EXISTS (SELECT 1 FROM trips t WHERE t.id = z.trip_id)
ON CONFLICT DO NOTHING;

INSERT INTO expenses (id, trip_id, title, category, note, payer_member_id, total_amount_hkd_cents, date,
                      created_at, updated_at, original_currency, original_amount_cents)
SELECT z.id, z.trip_id, z.title, z.category, z.note, z.payer_member_id, z.total_amount_hkd_cents, z.date,
       z.created_at, z.updated_at, z.original_currency, z.original_amount_cents
FROM z_expenses z
WHERE EXISTS (SELECT 1 FROM trips t WHERE t.id = z.trip_id)
  AND EXISTS (SELECT 1 FROM members m WHERE m.id = z.payer_member_id AND m.trip_id = z.trip_id)
ON CONFLICT DO NOTHING;

INSERT INTO expense_participants (expense_id, member_id, amount_cents)
SELECT z.expense_id, z.member_id, z.amount_cents FROM z_participants z
WHERE EXISTS (SELECT 1 FROM expenses e WHERE e.id = z.expense_id)
  AND EXISTS (SELECT 1 FROM members m WHERE m.id = z.member_id)
ON CONFLICT DO NOTHING;

\\echo '-- 合併後 Neon 數目'
SELECT (SELECT count(*) FROM trips) trips, (SELECT count(*) FROM members) members,
       (SELECT count(*) FROM expenses) expenses, (SELECT count(*) FROM expense_participants) participants;

\\if :{?check_code}
\\echo '-- 指定旅程檢查'
SELECT t.trip_code, t.name,
       (SELECT count(*) FROM members m WHERE m.trip_id = t.id) members,
       (SELECT count(*) FROM expenses e WHERE e.trip_id = t.id) expenses
FROM trips t WHERE t.trip_code = :'check_code';
\\endif

\\if :commit
  COMMIT;
  \\echo '已 COMMIT。'
\\else
  ROLLBACK;
  \\echo 'Dry run：已 ROLLBACK，Neon 冇改動。確認冇問題再用 COMMIT=1 跑。'
\\endif
SQL

echo "備份喺：$BACKUP_DIR"
