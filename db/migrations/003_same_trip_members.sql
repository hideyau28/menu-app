-- Migration 003: 付款人同分擔者必須屬於支出所屬嘅旅程
-- 背景：舊 FK 只保證 member 存在，唔保證同一個 trip。Zeabur 舊資料曾經有一筆
-- 付款人屬於另一個旅程嘅支出，前端結餘會變 NaN、還款方案錯誤顯示「全部已平數」。
-- App 層（actions.ts）已經有檢查；呢度喺 DB 層再鎖一次。
-- Idempotent：可以重複跑。

BEGIN;

-- 1. members (id, trip_id) 要 unique，複合 FK 先可以指住佢（id 本身已經係 PK，所以一定成立）
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'members_id_trip_id_key') THEN
    ALTER TABLE members ADD CONSTRAINT members_id_trip_id_key UNIQUE (id, trip_id);
  END IF;
END $$;

-- 2. 付款人：(payer_member_id, trip_id) 必須係同一個旅程嘅成員
--    先 NOT VALID 加，再 VALIDATE；如果有舊壞資料，VALIDATE 會失敗並 ROLLBACK 成個 migration。
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'expenses_payer_same_trip_fkey') THEN
    ALTER TABLE expenses
      ADD CONSTRAINT expenses_payer_same_trip_fkey
      FOREIGN KEY (payer_member_id, trip_id) REFERENCES members (id, trip_id) NOT VALID;
  END IF;
END $$;
ALTER TABLE expenses VALIDATE CONSTRAINT expenses_payer_same_trip_fkey;

-- 3. 分擔者：expense_participants 冇 trip_id 欄，用 trigger 檢查
CREATE OR REPLACE FUNCTION check_participant_same_trip() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM expenses e
    JOIN members m ON m.id = NEW.member_id
    WHERE e.id = NEW.expense_id AND m.trip_id = e.trip_id
  ) THEN
    RAISE EXCEPTION 'participant % does not belong to the trip of expense %', NEW.member_id, NEW.expense_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS expense_participants_same_trip ON expense_participants;
CREATE TRIGGER expense_participants_same_trip
  BEFORE INSERT OR UPDATE OF expense_id, member_id ON expense_participants
  FOR EACH ROW EXECUTE FUNCTION check_participant_same_trip();

-- 4. 現有資料檢查：有分擔者唔屬於同一旅程就中止
DO $$
DECLARE bad integer;
BEGIN
  SELECT count(*) INTO bad
  FROM expense_participants p
  JOIN expenses e ON e.id = p.expense_id
  JOIN members m ON m.id = p.member_id
  WHERE m.trip_id <> e.trip_id;
  IF bad > 0 THEN
    RAISE EXCEPTION '% existing participant rows belong to a different trip; fix them first', bad;
  END IF;
END $$;

COMMIT;
