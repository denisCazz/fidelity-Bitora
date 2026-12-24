-- Google Wallet: momento in cui Google conferma che il cliente ha davvero salvato la tessera (hasUsers).
-- google_wallet_at resta il momento in cui ha toccato il pulsante. Idempotente.
SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'loyalty_cards' AND COLUMN_NAME = 'google_saved_at'
);
SET @sql := IF(@exists = 0, 'ALTER TABLE loyalty_cards ADD COLUMN google_saved_at DATETIME(3) NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
