CREATE TABLE IF NOT EXISTS platform_state (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  admin_password_hash TEXT,
  catalog JSONB NOT NULL DEFAULT '[]'::jsonb,
  packages JSONB NOT NULL DEFAULT '[]'::jsonb,
  promotions JSONB NOT NULL DEFAULT '{"slides":[],"campaigns":[],"discounts":[],"popups":[]}'::jsonb,
  revision BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT GENERATED ALWAYS AS (LOWER(BTRIM(email))) STORED,
  phone TEXT NOT NULL DEFAULT '',
  account_type TEXT NOT NULL CHECK (account_type IN ('cliente', 'vendedor')),
  store_name TEXT,
  store_category TEXT,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'suspenso')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  workspace JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_accounts_email_normalized_unique UNIQUE (email_normalized)
);

CREATE INDEX IF NOT EXISTS user_accounts_status_idx ON user_accounts(status);
CREATE INDEX IF NOT EXISTS user_accounts_account_type_idx ON user_accounts(account_type);
CREATE INDEX IF NOT EXISTS user_accounts_created_at_idx ON user_accounts(created_at DESC);

CREATE TABLE IF NOT EXISTS intermediary_relations (
  id TEXT PRIMARY KEY,
  host_vendor_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
  host_store_name TEXT NOT NULL,
  intermediary_user_id TEXT NOT NULL,
  intermediary_name TEXT NOT NULL,
  intermediary_email TEXT NOT NULL,
  commission_percent SMALLINT NOT NULL CHECK (commission_percent BETWEEN 1 AND 40),
  status TEXT NOT NULL CHECK (status IN ('ativo', 'pendente')),
  role_type TEXT NOT NULL CHECK (role_type IN ('adicionado_pela_loja', 'candidatura_intermediario')),
  notes TEXT,
  created_at DATE NOT NULL DEFAULT CURRENT_DATE,
  CONSTRAINT intermediary_relations_unique UNIQUE (host_vendor_id, intermediary_user_id)
);

CREATE INDEX IF NOT EXISTS intermediary_relations_intermediary_idx ON intermediary_relations(intermediary_user_id);
CREATE INDEX IF NOT EXISTS intermediary_relations_host_idx ON intermediary_relations(host_vendor_id);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id TEXT,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('user', 'admin', 'system')),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_events_created_at_idx ON audit_events(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_entity_idx ON audit_events(entity_type, entity_id);
