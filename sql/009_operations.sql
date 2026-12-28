-- Operazioni di cassa ripetibili senza doppi timbri, timbri annullati, consegna dei messaggi
-- e avvisi ai titolari sulla fine della prova. Idempotente.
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
-- Codice dell'operazione scelto dalla cassa: se la stessa richiesta arriva due volte vale una volta sola.
CALL fb_add_column('loyalty_stamps', 'op_id', 'ALTER TABLE loyalty_stamps ADD COLUMN op_id VARCHAR(64) NULL, ADD UNIQUE KEY uq_stamps_op (card_id, op_id)');
-- Timbro tolto subito dopo: non conta come visita.
CALL fb_add_column('loyalty_stamps', 'undone_at', 'ALTER TABLE loyalty_stamps ADD COLUMN undone_at DATETIME(3) NULL');
-- Data (businesses.news_at) dell'ultimo messaggio consegnato a questa tessera su Google Wallet.
CALL fb_add_column('loyalty_cards', 'news_sent_at', 'ALTER TABLE loyalty_cards ADD COLUMN news_sent_at DATETIME(3) NULL');
DROP PROCEDURE fb_add_column;

-- I messaggi già mandati prima di questa versione non vanno rimandati.
UPDATE loyalty_cards SET news_sent_at = UTC_TIMESTAMP(3) WHERE news_sent_at IS NULL;

-- Email di servizio ai titolari (fine prova, cancellazione dei dati): una volta per tipo e scadenza.
CREATE TABLE IF NOT EXISTS business_notices (
  business_id VARCHAR(64) NOT NULL,
  kind VARCHAR(32) NOT NULL,
  ref_at DATETIME(3) NOT NULL,
  sent_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (business_id, kind, ref_at),
  CONSTRAINT fk_notices_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
