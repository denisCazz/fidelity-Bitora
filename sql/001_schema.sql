-- Fidelity Bitora: un solo database per tutte le aziende.
-- Ogni riga di clienti, timbri e codici è legata a un'azienda (business_id).
-- Idempotente.

CREATE TABLE IF NOT EXISTS businesses (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  -- draft: tessera in configurazione; published: QR attivo, i clienti possono iscriversi
  status VARCHAR(16) NOT NULL DEFAULT 'draft',
  published_at DATETIME(3) NULL,
  -- Aspetto e regole della tessera (vedi src/lib/card-design.ts)
  design JSON NOT NULL,
  logo MEDIUMBLOB NULL,
  logo_mime VARCHAR(32) NULL,
  -- Ultimo messaggio inviato a tutte le tessere
  news VARCHAR(255) NOT NULL DEFAULT '',
  news_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_businesses_slug (slug),
  UNIQUE KEY uq_businesses_email (email),
  CONSTRAINT chk_businesses_status CHECK (status IN ('draft', 'published'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS loyalty_cards (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  first_name VARCHAR(120) NOT NULL,
  last_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(64) NOT NULL DEFAULT '',
  birthday DATE NULL,
  stamps INT NOT NULL DEFAULT 0,
  rewards_redeemed INT NOT NULL DEFAULT 0,
  auth_token VARCHAR(64) NOT NULL,
  last_visit_at DATETIME(3) NULL,
  -- Invito a tornare: testo e visita per cui è già stato mandato
  nudge_text VARCHAR(255) NOT NULL DEFAULT '',
  nudge_visit_at DATETIME(3) NULL,
  ip_hash VARCHAR(64) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_cards_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  UNIQUE KEY uq_cards_business_email (business_id, email),
  INDEX idx_cards_business_updated (business_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS loyalty_stamps (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  card_id VARCHAR(64) NOT NULL,
  delta INT NOT NULL,
  reason VARCHAR(32) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_stamps_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_stamps_card FOREIGN KEY (card_id) REFERENCES loyalty_cards(id) ON DELETE CASCADE,
  CONSTRAINT chk_stamps_reason CHECK (reason IN ('visit', 'manual', 'redeem')),
  INDEX idx_stamps_card (card_id, created_at),
  INDEX idx_stamps_business (business_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Codici di accesso via email dei clienti (uno per azienda + email)
CREATE TABLE IF NOT EXISTS login_codes (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  code_hash VARCHAR(64) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_codes_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  INDEX idx_codes_lookup (business_id, email, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wallet_registrations (
  device_library_id VARCHAR(128) NOT NULL,
  serial VARCHAR(64) NOT NULL,
  push_token VARCHAR(255) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (device_library_id, serial),
  CONSTRAINT fk_wallet_reg_card FOREIGN KEY (serial) REFERENCES loyalty_cards(id) ON DELETE CASCADE,
  INDEX idx_wallet_reg_serial (serial)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
