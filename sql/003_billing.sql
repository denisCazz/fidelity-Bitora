-- Abbonamento dei negozi: 14 giorni di prova, poi 9,90 €/mese (Stripe).
-- subscription_status:
--   trialing  prova in corso (fino a trial_ends_at)
--   active    abbonamento pagato
--   past_due  pagamento non riuscito (Stripe riprova; il negozio resta attivo)
--   canceled  abbonamento annullato
--   free      gratuito, deciso dall'amministratore della piattaforma
-- Idempotente.
DROP PROCEDURE IF EXISTS fb_add_column;
CREATE PROCEDURE fb_add_column(IN col VARCHAR(64), IN ddl TEXT)
BEGIN
  IF (SELECT COUNT(*) FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'businesses' AND COLUMN_NAME = col) = 0 THEN
    SET @ddl := ddl;
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END;
CALL fb_add_column('subscription_status', "ALTER TABLE businesses ADD COLUMN subscription_status VARCHAR(16) NOT NULL DEFAULT 'trialing'");
CALL fb_add_column('trial_ends_at', 'ALTER TABLE businesses ADD COLUMN trial_ends_at DATETIME(3) NULL');
CALL fb_add_column('current_period_end', 'ALTER TABLE businesses ADD COLUMN current_period_end DATETIME(3) NULL');
CALL fb_add_column('stripe_customer_id', 'ALTER TABLE businesses ADD COLUMN stripe_customer_id VARCHAR(64) NULL');
CALL fb_add_column('stripe_subscription_id', 'ALTER TABLE businesses ADD COLUMN stripe_subscription_id VARCHAR(64) NULL');
DROP PROCEDURE fb_add_column;

-- Negozi già esistenti: 14 giorni di prova dalla registrazione
UPDATE businesses SET trial_ends_at = DATE_ADD(created_at, INTERVAL 14 DAY) WHERE trial_ends_at IS NULL;
