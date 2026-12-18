-- Auguri di compleanno: anno dell'ultimo augurio inviato per ogni tessera (uno all'anno).
-- Idempotente.
DROP PROCEDURE IF EXISTS fb_add_column;
CREATE PROCEDURE fb_add_column(IN tbl VARCHAR(64), IN col VARCHAR(64), IN ddl TEXT)
BEGIN
  IF (SELECT COUNT(*) FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND COLUMN_NAME = col) = 0 THEN
    SET @ddl := ddl;
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END;
CALL fb_add_column('loyalty_cards', 'birthday_year', 'ALTER TABLE loyalty_cards ADD COLUMN birthday_year INT NULL');
DROP PROCEDURE fb_add_column;

-- Nuovo motivo dei movimenti di timbri: 'birthday' (timbri regalati per il compleanno).
DROP PROCEDURE IF EXISTS fb_reason_check;
CREATE PROCEDURE fb_reason_check()
BEGIN
  IF (SELECT COUNT(*) FROM information_schema.CHECK_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'chk_stamps_reason'
        AND CHECK_CLAUSE LIKE '%birthday%') = 0 THEN
    IF (SELECT COUNT(*) FROM information_schema.CHECK_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'chk_stamps_reason') > 0 THEN
      ALTER TABLE loyalty_stamps DROP CONSTRAINT chk_stamps_reason;
    END IF;
    ALTER TABLE loyalty_stamps
      ADD CONSTRAINT chk_stamps_reason CHECK (reason IN ('visit', 'manual', 'redeem', 'birthday'));
  END IF;
END;
CALL fb_reason_check();
DROP PROCEDURE fb_reason_check;
