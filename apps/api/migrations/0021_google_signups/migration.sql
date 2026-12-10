-- Inscription via Google : le compte n'est créé qu'après saisie du code reçu par e-mail.
CREATE TABLE IF NOT EXISTS google_signups (
  id          CHAR(26) PRIMARY KEY,
  token_hash  TEXT NOT NULL UNIQUE,
  sub         TEXT NOT NULL,
  email       TEXT NOT NULL,
  first_name  TEXT NOT NULL DEFAULT '',
  last_name   TEXT NOT NULL DEFAULT '',
  code_hash   TEXT NOT NULL,
  dest        TEXT NOT NULL DEFAULT '/compte',
  attempts    INT NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ(3) NOT NULL,
  created_at  TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS google_signups_email_idx ON google_signups (email);
