-- Avis clients : un avis par acheteur et par produit, réservé aux produits livrés
CREATE TABLE IF NOT EXISTS reviews (
  id          CHAR(26) PRIMARY KEY,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id     CHAR(26) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
CREATE INDEX IF NOT EXISTS reviews_product_idx ON reviews(product_id, created_at DESC);
-- Les notes de démonstration d'origine ne reposent sur aucun avis réel : elles repartent de zéro.
UPDATE products SET rating = 0, reviews = 0;
