-- Google Wallet: momento in cui la tessera è stata creata su Google (pulsante "Aggiungi a Google Wallet").
-- Le tessere con questa data vengono aggiornate anche su Google a ogni timbro.
-- Idempotente (MySQL 8 non ha ADD COLUMN IF NOT EXISTS).
SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'loyalty_cards' AND COLUMN_NAME = 'google_wallet_at'
);
SET @sql := IF(@exists = 0, 'ALTER TABLE loyalty_cards ADD COLUMN google_wallet_at DATETIME(3) NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
