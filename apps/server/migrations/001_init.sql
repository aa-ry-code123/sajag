-- Sajag initial schema. Timestamps are stored as epoch milliseconds (bigint) to match the shared types.

CREATE TABLE IF NOT EXISTS accounts (
  id            uuid PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  guardian_name text NOT NULL,
  consent_at    bigint NOT NULL,
  created_at    bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
  id          uuid PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name        text NOT NULL,
  avatar      jsonb NOT NULL,
  age_band    text NOT NULL,
  language    text NOT NULL,
  created_at  bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS players_account_idx ON players(account_id);

CREATE TABLE IF NOT EXISTS progress (
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  chapter_id  text NOT NULL,
  status      text NOT NULL,
  best_score  int NOT NULL DEFAULT 0,
  stars       int NOT NULL DEFAULT 0,
  attempts    int NOT NULL DEFAULT 0,
  updated_at  bigint NOT NULL,
  PRIMARY KEY (player_id, chapter_id)
);

CREATE TABLE IF NOT EXISTS events (
  id               text PRIMARY KEY,
  player_id        uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ts               bigint NOT NULL,
  source           text NOT NULL,
  chapter_id       text,
  scenario_id      text NOT NULL,
  skill            text NOT NULL,
  outcome          text NOT NULL,
  quality          real NOT NULL,
  difficulty       smallint NOT NULL,
  red_flags_found  smallint,
  red_flags_total  smallint,
  detail           text NOT NULL,
  time_ms          int
);
CREATE INDEX IF NOT EXISTS events_player_ts_idx ON events(player_id, ts DESC);

CREATE TABLE IF NOT EXISTS world_state (
  player_id  uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  world      jsonb NOT NULL,
  updated_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS play_sessions (
  id         bigserial PRIMARY KEY,
  player_id  uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  start_ts   bigint NOT NULL,
  end_ts     bigint NOT NULL,
  UNIQUE (player_id, start_ts)
);

-- Parent Data Center password, separate from the account password.
CREATE TABLE IF NOT EXISTS vault (
  account_id    uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  updated_at    bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id          text PRIMARY KEY,           -- base64url credential id
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  public_key  bytea NOT NULL,
  counter     bigint NOT NULL DEFAULT 0,
  transports  jsonb,
  created_at  bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS webauthn_challenges (
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind        text NOT NULL,             -- 'register' | 'auth'
  challenge   text NOT NULL,
  expires_at  bigint NOT NULL,
  PRIMARY KEY (account_id, kind)
);

CREATE TABLE IF NOT EXISTS extension_devices (
  id          uuid PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  label       text NOT NULL,
  token_hash  text NOT NULL UNIQUE,      -- SHA-256 of the device token; the token itself is never stored
  enabled     boolean NOT NULL DEFAULT true,
  frequency   real NOT NULL DEFAULT 2,
  paired_at   bigint NOT NULL,
  last_sync_at bigint
);

CREATE TABLE IF NOT EXISTS pair_codes (
  code_hash   text PRIMARY KEY,
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  expires_at  bigint NOT NULL,
  used_at     bigint
);

-- Only drill outcomes: no URLs, page text, typed values or messages.
CREATE TABLE IF NOT EXISTS extension_logs (
  id                text PRIMARY KEY,
  device_id         uuid NOT NULL REFERENCES extension_devices(id) ON DELETE CASCADE,
  player_id         uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ts                bigint NOT NULL,
  drill_id          text NOT NULL,
  skill             text NOT NULL,
  action            text NOT NULL,
  recognised_signs  jsonb NOT NULL,
  site_category     text NOT NULL,
  response_ms       int NOT NULL
);
CREATE INDEX IF NOT EXISTS extension_logs_player_idx ON extension_logs(player_id, ts DESC);

CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at bigint NOT NULL);
