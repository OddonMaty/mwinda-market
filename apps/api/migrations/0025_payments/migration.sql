-- Encaissements par l'agrégateur (SaaSpay) : une ligne par session de paiement hébergée.
CREATE TABLE IF NOT EXISTS payments (
  id             CHAR(26) PRIMARY KEY,
  order_id       CHAR(26) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider       VARCHAR(20) NOT NULL DEFAULT 'saspay',
  session_id     VARCHAR(64) NOT NULL UNIQUE,
  checkout_url   TEXT NOT NULL,
  amount         NUMERIC(14,2) NOT NULL,
  currency       CHAR(3) NOT NULL,
  status         VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','expired','cancelled','review')),
  transaction_id VARCHAR(64) UNIQUE,
  charged        NUMERIC(14,2),
  net_amount     NUMERIC(14,2),
  created_at     TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  paid_at        TIMESTAMPTZ(3)
);
CREATE INDEX IF NOT EXISTS payments_order ON payments (order_id);
CREATE INDEX IF NOT EXISTS payments_pending ON payments (status, created_at) WHERE status = 'pending';
