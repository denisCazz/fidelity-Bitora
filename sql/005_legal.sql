-- Tutela legale e GDPR:
--  users.terms_*                  accettazione di Termini e DPA (versione e data)
--  businesses.legal               dati del negozio come titolare del trattamento (JSON)
--  businesses.cancel_at_period_end disdetta programmata a fine periodo (Stripe)
--  loyalty_cards.marketing_consent_at consenso facoltativo a novità e promozioni del negozio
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
CALL fb_add_column('users', 'terms_accepted_at', 'ALTER TABLE users ADD COLUMN terms_accepted_at DATETIME(3) NULL');
CALL fb_add_column('users', 'terms_version', 'ALTER TABLE users ADD COLUMN terms_version VARCHAR(16) NULL');
CALL fb_add_column('businesses', 'legal', 'ALTER TABLE businesses ADD COLUMN legal JSON NULL');
CALL fb_add_column('businesses', 'cancel_at_period_end', 'ALTER TABLE businesses ADD COLUMN cancel_at_period_end TINYINT(1) NOT NULL DEFAULT 0');
CALL fb_add_column('loyalty_cards', 'marketing_consent_at', 'ALTER TABLE loyalty_cards ADD COLUMN marketing_consent_at DATETIME(3) NULL');
DROP PROCEDURE fb_add_column;

-- Tessere già emesse: il testo accettato includeva le notifiche con le novità del negozio.
UPDATE loyalty_cards SET marketing_consent_at = consent_at WHERE marketing_consent_at IS NULL;
