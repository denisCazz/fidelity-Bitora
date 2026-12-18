-- Fidelity Bitora: un solo database per tutte le aziende.
--
--   users ── business_members ── businesses        (chi gestisce i negozi, con ruolo)
--   customers ── loyalty_cards ── businesses       (un account cliente, una tessera per negozio)
--
-- Ogni dato di un negozio (tessere, timbri, inviti) porta business_id.
-- Idempotente.

-- Persone che usano il pannello (titolari e staff)
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS businesses (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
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
  CONSTRAINT chk_businesses_status CHECK (status IN ('draft', 'published'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- owner: configura tessera, QR, messaggi, staff; staff: solo clienti, timbri e premi
CREATE TABLE IF NOT EXISTS business_members (
  business_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  role VARCHAR(16) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (business_id, user_id),
  CONSTRAINT fk_members_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_members_role CHECK (role IN ('owner', 'staff')),
  INDEX idx_members_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS business_invites (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(16) NOT NULL,
  token_hash VARCHAR(64) NOT NULL,
  invited_by VARCHAR(64) NULL,
  expires_at DATETIME(3) NOT NULL,
  accepted_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_invites_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT chk_invites_role CHECK (role IN ('owner', 'staff')),
  UNIQUE KEY uq_invites_token (token_hash),
  INDEX idx_invites_business (business_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Account cliente unico: lo stesso per tutti i negozi
CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  first_name VARCHAR(120) NOT NULL,
  last_name VARCHAR(120) NOT NULL,
  phone VARCHAR(64) NOT NULL DEFAULT '',
  birthday DATE NULL,
  ip_hash VARCHAR(64) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_customers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Una tessera per cliente e negozio
CREATE TABLE IF NOT EXISTS loyalty_cards (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  customer_id VARCHAR(64) NOT NULL,
  stamps INT NOT NULL DEFAULT 0,
  rewards_redeemed INT NOT NULL DEFAULT 0,
  auth_token VARCHAR(64) NOT NULL,
  last_visit_at DATETIME(3) NULL,
  -- Invito a tornare: testo e visita per cui è già stato mandato
  nudge_text VARCHAR(255) NOT NULL DEFAULT '',
  nudge_visit_at DATETIME(3) NULL,
  -- Consenso al trattamento dati dato a questo negozio
  consent_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_cards_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_cards_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  UNIQUE KEY uq_cards_business_customer (business_id, customer_id),
  INDEX idx_cards_customer (customer_id),
  INDEX idx_cards_business_updated (business_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS loyalty_stamps (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  card_id VARCHAR(64) NOT NULL,
  delta INT NOT NULL,
  reason VARCHAR(32) NOT NULL,
  -- Chi dello staff ha dato o tolto il timbro
  user_id VARCHAR(64) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_stamps_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_stamps_card FOREIGN KEY (card_id) REFERENCES loyalty_cards(id) ON DELETE CASCADE,
  CONSTRAINT fk_stamps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_stamps_reason CHECK (reason IN ('visit', 'manual', 'redeem', 'birthday')),
  INDEX idx_stamps_card (card_id, created_at),
  INDEX idx_stamps_business (business_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Codici di accesso via email dei clienti (validi per tutti i negozi)
CREATE TABLE IF NOT EXISTS login_codes (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  code_hash VARCHAR(64) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_codes_lookup (email, created_at)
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
