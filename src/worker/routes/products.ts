import { Hono } from 'hono';
import { getProductsCacheVersion } from '../cache';
import { rateLimit } from '../middleware';
import type { AppVariables, Env } from '../types';

export const productRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

productRoutes.use('*', rateLimit('read', 120, 60));

interface ProductRow {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  description: string;
  specs_json: string;
  image_url: string;
  badge: string | null;
  rating: number;
  sold_count: number;
  is_featured: number;
  is_active: number;
  created_at: string;
  min_price: number;
  max_price: number;
  total_stock: number;
}

interface VariantRow {
  id: string;
  product_id: string;
  sku: string;
  color: string;
  color_hex: string;
  ram: string;
  storage: string;
  price: number;
  original_price: number | null;
  stock: number;
  image_url: string | null;
}

async function attachVariants(db: D1Database, products: ProductRow[]) {
  if (products.length === 0) return [];
  const ids = products.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');
  const variantsRes = await db
    .prepare(
      `SELECT id, product_id, sku, color, color_hex, ram, storage, price, original_price, stock, image_url
       FROM product_variants
       WHERE product_id IN (${placeholders})
       ORDER BY price ASC`
    )
    .bind(...ids)
    .all<VariantRow>();

  const byProduct = new Map<string, VariantRow[]>();
  for (const v of variantsRes.results) {
    const arr = byProduct.get(v.product_id) || [];
    arr.push(v);
    byProduct.set(v.product_id, arr);
  }

  return products.map((p) => ({
    ...p,
    specs: JSON.parse(p.specs_json),
    variants: byProduct.get(p.id) || [],
  }));
}

productRoutes.get('/categories', async (c) => {
  const res = await c.env.DB.prepare(
    'SELECT id, name, slug, description FROM categories ORDER BY name ASC'
  ).all();
  return c.json({ categories: res.results });
});

productRoutes.get('/featured', async (c) => {
  const cacheKey = 'v4:cache:products:featured';
  const cached = await c.env.CACHE_KV.get(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json(JSON.parse(cached));
  }

  const res = await c.env.DB.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            COALESCE(MIN(v.price), 0) AS min_price,
            COALESCE(MAX(v.price), 0) AS max_price,
            COALESCE(SUM(v.stock), 0) AS total_stock
     FROM products p
     JOIN categories c ON p.category_id = c.id
     LEFT JOIN product_variants v ON p.id = v.product_id
     WHERE p.is_active = 1 AND p.is_featured = 1
     GROUP BY p.id
     ORDER BY p.sold_count DESC, p.created_at DESC
     LIMIT 8`
  ).all<ProductRow>();

  const items = await attachVariants(c.env.DB, res.results);
  const payload = { products: items };
  await c.env.CACHE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 180 });
  c.header('X-Cache', 'MISS');
  return c.json(payload);
});

productRoutes.get('/', async (c) => {
  const q = (c.req.query('q') || '').trim();
  const brand = (c.req.query('brand') || '').trim();
  const minPrice = c.req.query('minPrice') ? Number(c.req.query('minPrice')) : null;
  const maxPrice = c.req.query('maxPrice') ? Number(c.req.query('maxPrice')) : null;
  const ram = (c.req.query('ram') || '').trim();
  const storage = (c.req.query('storage') || '').trim();
  const sort = c.req.query('sort') || 'featured';

  const ver = await getProductsCacheVersion(c.env.CACHE_KV);
  const cacheKey = `v4:cache:products:list:v${ver}:${q}:${brand}:${minPrice ?? ''}:${maxPrice ?? ''}:${ram}:${storage}:${sort}`;
  const cached = await c.env.CACHE_KV.get(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json(JSON.parse(cached));
  }

  const conditions: string[] = ['p.is_active = 1'];
  const params: (string | number)[] = [];

  if (q) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (brand) {
    conditions.push('c.slug = ?');
    params.push(brand);
  }
  if (ram) {
    conditions.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.ram = ?)');
    params.push(ram);
  }
  if (storage) {
    conditions.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.storage = ?)');
    params.push(storage);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    conditions.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price >= ?)');
    params.push(minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    conditions.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price <= ?)');
    params.push(maxPrice);
  }

  let orderBy = 'p.is_featured DESC, p.sold_count DESC, p.created_at DESC';
  if (sort === 'newest') orderBy = 'p.created_at DESC';
  else if (sort === 'price_asc') orderBy = 'min_price ASC';
  else if (sort === 'price_desc') orderBy = 'min_price DESC';
  else if (sort === 'bestseller') orderBy = 'p.sold_count DESC';

  const sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug,
           COALESCE(MIN(v.price), 0) AS min_price,
           COALESCE(MAX(v.price), 0) AS max_price,
           COALESCE(SUM(v.stock), 0) AS total_stock
    FROM products p
    JOIN categories c ON p.category_id = c.id
    LEFT JOIN product_variants v ON p.id = v.product_id
    WHERE ${conditions.join(' AND ')}
    GROUP BY p.id
    ORDER BY ${orderBy}
  `;

  const res = await c.env.DB.prepare(sql).bind(...params).all<ProductRow>();
  const products = await attachVariants(c.env.DB, res.results);
  const payload = { products, total: products.length };

  await c.env.CACHE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 120 });
  c.header('X-Cache', 'MISS');
  return c.json(payload);
});

productRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const cacheKey = `v4:cache:product:${id}`;
  const cached = await c.env.CACHE_KV.get(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json(JSON.parse(cached));
  }

  const product = await c.env.DB.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            COALESCE(MIN(v.price), 0) AS min_price,
            COALESCE(MAX(v.price), 0) AS max_price,
            COALESCE(SUM(v.stock), 0) AS total_stock
     FROM products p
     JOIN categories c ON p.category_id = c.id
     LEFT JOIN product_variants v ON p.id = v.product_id
     WHERE (p.id = ? OR p.slug = ?) AND p.is_active = 1
     GROUP BY p.id`
  )
    .bind(id, id)
    .first<ProductRow>();

  if (!product) {
    return c.json({ error: 'Không tìm thấy sản phẩm.' }, 404);
  }

  const [enriched] = await attachVariants(c.env.DB, [product]);

  const relatedRes = await c.env.DB.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            COALESCE(MIN(v.price), 0) AS min_price,
            COALESCE(MAX(v.price), 0) AS max_price,
            COALESCE(SUM(v.stock), 0) AS total_stock
     FROM products p
     JOIN categories c ON p.category_id = c.id
     LEFT JOIN product_variants v ON p.id = v.product_id
     WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
     GROUP BY p.id
     ORDER BY p.sold_count DESC
     LIMIT 4`
  )
    .bind(product.category_id, product.id)
    .all<ProductRow>();

  const related = await attachVariants(c.env.DB, relatedRes.results);
  const payload = { product: enriched, related };
  await c.env.CACHE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 300 });
  c.header('X-Cache', 'MISS');
  return c.json(payload);
});
