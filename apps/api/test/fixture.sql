-- Disposable PostgreSQL schema for the tables touched by the audit flow.
CREATE TABLE organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), clerk_org_id text UNIQUE,
  slug text, name text NOT NULL, plan text DEFAULT 'free', db_mode text DEFAULT 'HOSTED',
  encrypted_connection_url text, kms_iv text, last_sealed_hash text, last_sealed_sequence bigint,
  created_at timestamp DEFAULT now(), updated_at timestamp DEFAULT now()
);
CREATE TABLE api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL REFERENCES organisations,
  hashed_key text UNIQUE NOT NULL, prefix text, name text, scopes jsonb NOT NULL, status text NOT NULL,
  created_by_user_id text, revoked_at timestamp, created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now(), expires_at timestamp
);
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL REFERENCES organisations,
  sequence bigint NOT NULL, action text NOT NULL, actor jsonb NOT NULL, target jsonb, metadata jsonb,
  hash text NOT NULL, previous_hash text NOT NULL, idempotency_key text, api_key_id text,
  chain_version integer DEFAULT 1, hash_algorithm text DEFAULT 'sha384', created_at timestamp NOT NULL,
  UNIQUE (organisation_id, sequence), UNIQUE (organisation_id, idempotency_key)
);
