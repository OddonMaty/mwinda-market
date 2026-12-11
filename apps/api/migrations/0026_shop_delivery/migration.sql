-- Conditions de livraison de la boutique (affichées aux acheteurs)
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_zones    TEXT;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_days_min SMALLINT;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_days_max SMALLINT;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_fee_usd  NUMERIC(10,2); -- NULL = à convenir avec la boutique, 0 = gratuite
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_note     TEXT;
