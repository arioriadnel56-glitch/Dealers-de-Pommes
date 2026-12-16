-- Jeu de données de charge : 3000 produits publiés avec une photo chacun (à n'utiliser qu'en test).
TRUNCATE products CASCADE;
INSERT INTO products (id, name, slug, description, price, brand, model, available, stock, status, featured, condition, category_id, published_at, updated_at)
SELECT 'bench'||g, 'Produit test '||g||' '||(ARRAY['iPhone','iPad','MacBook','AirPods','Watch'])[1+g%5], 'produit-test-'||g,
  'Description du produit numéro '||g||' avec du texte pour la recherche', 50000+g*100, 'Apple', 'M'||g, true, 10, 'PUBLISHED', g%40=0,
  (ARRAY['SEALED','NEW','USED'])[1+g%3]::"Condition",
  (SELECT id FROM categories ORDER BY position OFFSET g%7 LIMIT 1), now() - (g||' minutes')::interval, now()
FROM generate_series(1,3000) g;
INSERT INTO product_images (id, product_id, key, thumb_key, url, thumb_url, position, is_primary)
SELECT 'img'||g||'_'||n, 'bench'||g, 'products/b'||g||'_'||n||'.webp', 'products/bt'||g||'_'||n||'.webp',
  'http://127.0.0.1:5555/dealers-test/products/b'||g||'_'||n||'.webp', 'http://127.0.0.1:5555/dealers-test/products/bt'||g||'_'||n||'.webp', n, n=0
FROM generate_series(1,3000) g, generate_series(0,1) n;
