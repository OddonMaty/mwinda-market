-- Favoris liés au compte (synchronisés entre appareils).
CREATE TABLE IF NOT EXISTS favorites (
  user_id    CHAR(26) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS favorites_product_idx ON favorites (product_id);
