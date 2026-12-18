-- Piani: mensile 14,90 € o annuale 149 € (IVA inclusa).
--  price_locked_cents  prezzo mensile bloccato per i negozi registrati prima del cambio (9,90 €)
--  plan_amount / plan_interval  importo e periodicità dell'abbonamento Stripe attivo (dal webhook)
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
CALL fb_add_column('businesses', 'price_locked_cents', 'ALTER TABLE businesses ADD COLUMN price_locked_cents INT NULL');
CALL fb_add_column('businesses', 'plan_amount', 'ALTER TABLE businesses ADD COLUMN plan_amount INT NULL');
CALL fb_add_column('businesses', 'plan_interval', 'ALTER TABLE businesses ADD COLUMN plan_interval VARCHAR(8) NULL');
DROP PROCEDURE fb_add_column;

-- Negozi già registrati: mantengono 9,90 € al mese (o 99 € all'anno), come visto all'iscrizione.
UPDATE businesses SET price_locked_cents = 990 WHERE price_locked_cents IS NULL;
-- Abbonamenti già attivi: erano tutti mensili a 9,90 €.
UPDATE businesses SET plan_amount = 990, plan_interval = 'month'
WHERE stripe_subscription_id IS NOT NULL AND plan_amount IS NULL;
