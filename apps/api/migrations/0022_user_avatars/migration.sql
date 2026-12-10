-- Photo de profil des comptes (petite image, stockée à part pour ne pas alourdir la table users).
CREATE TABLE IF NOT EXISTS user_avatars (
  user_id      CHAR(26) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  content_type VARCHAR(20) NOT NULL,
  bytes        BYTEA NOT NULL,
  updated_at   TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
