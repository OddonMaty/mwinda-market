-- Traçabilité des encaissements : date et référence du paiement confirmé (opérateur ou confirmation manuelle de l'admin).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ(3);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref VARCHAR(100);
