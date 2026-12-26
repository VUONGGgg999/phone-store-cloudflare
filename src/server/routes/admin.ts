import crypto from 'node:crypto';
import { Hono } from 'hono';
import { invalidateProductCaches } from '../cache.js';
import { getDb, runImmediateTx } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware.js';
import type { AppVariables } from '../types.js';

export const adminRoutes = new Hono<{ Variables: AppVariables }>();

adminRoutes.use('*', requireAuth, requireAdmin);

adminRoutes.get('/stats', async (c) => {
  const db = getDb();

  const revenueRow = db
    .prepare(
      "SELECT COALESCE(SUM(total_amount), 0) AS total_revenue, COUNT(*) AS valid_orders FROM orders WHERE status != 'CANCELLED'"
    )
    .get() as { total_revenue: number; valid_orders: number } | undefined;

  const countRow = db
    .prepare(
      'SELECT (SELECT COUNT(*) FROM products WHERE is_active = 1) AS total_products, (SELECT COUNT(*) FROM product_variants) AS total_variants'
    )
    .get() as { total_products: number; total_variants: number } | undefined;

  const ordersByStatus = db
    .prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status')
    .all() as Array<{ status: string; count: number }>;

  const topProducts = db
    .prepare(
      `SELECT oi.product_name, SUM(oi.quantity) AS total_sold, SUM(oi.unit_price * oi.quantity) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status != 'CANCELLED'
       GROUP BY oi.product_name
       ORDER BY revenue DESC
       LIMIT 6`
    )
    .all();

  const brandRevenue = db
    .prepare(
      `SELECT c.name AS brand_name, COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue, COALESCE(SUM(oi.quantity), 0) AS units_sold
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN product_variants v ON v.product_id = p.id
       LEFT JOIN order_items oi ON oi.variant_id = v.id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 'CANCELLED'
       GROUP BY c.id
       ORDER BY revenue DESC`
    )
    .all();

  const lowStockVariants = db
    .prepare(
      `SELECT v.id, v.sku, v.color, v.ram, v.storage, v.stock, p.name AS product_name
       FROM product_variants v
       JOIN products p ON v.product_id = p.id
       WHERE v.stock <= 5 AND p.is_active = 1
       ORDER BY v.stock ASC
       LIMIT 12`
    )
    .all();

  return c.json({
    totalRevenue: revenueRow?.total_revenue ?? 0,
    validOrders: revenueRow?.valid_orders ?? 0,
    totalProducts: countRow?.total_products ?? 0,
    totalVariants: countRow?.total_variants ?? 0,
    ordersByStatus,
    topProducts,
    brandRevenue,
    lowStockVariants,
  });
});

adminRoutes.post('/categories', async (c) => {
  const body = await c.req
    .json<{ name?: string; slug?: string; description?: string }>()
    .catch(() => null);
  if (!body?.name?.trim() || !body?.slug?.trim()) {
    return c.json({ error: 'Vui lòng nhập tên và slug danh mục.' }, 400);
  }
  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  getDb()
    .prepare('INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)')
    .run(id, body.name.trim(), body.slug.trim().toLowerCase(), body.description?.trim() || null);
  await invalidateProductCaches();
  return c.json({ id, name: body.name.trim(), slug: body.slug.trim().toLowerCase() }, 201);
});

adminRoutes.get('/products', async (c) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ORDER BY p.created_at DESC`
    )
    .all() as Array<{ id: string; specs_json: string }>;

  const variants = db
    .prepare('SELECT * FROM product_variants ORDER BY price ASC')
    .all() as Array<{ product_id: string }>;

  const byProduct = new Map<string, unknown[]>();
  for (const v of variants) {
    const arr = byProduct.get(v.product_id) || [];
    arr.push(v);
    byProduct.set(v.product_id, arr);
  }

  return c.json({
    products: rows.map((p) => ({
      ...p,
      specs: JSON.parse(p.specs_json),
      variants: byProduct.get(p.id) || [],
    })),
  });
});

adminRoutes.post('/products', async (c) => {
  const body = await c.req
    .json<{
      categoryId?: string;
      name?: string;
      slug?: string;
      description?: string;
      specs?: Record<string, string>;
      imageUrl?: string;
      isFeatured?: boolean;
      variants?: Array<{
        sku: string;
        color: string;
        colorHex?: string;
        ram: string;
        storage: string;
        price: number;
        originalPrice?: number;
        stock: number;
        imageUrl?: string;
      }>;
    }>()
    .catch(() => null);

  if (!body?.categoryId || !body?.name?.trim() || !body?.slug?.trim() || !body.variants?.length) {
    return c.json({ error: 'Thiếu thông tin sản phẩm hoặc phiên bản.' }, 400);
  }

  const productId = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const defaultImg = body.imageUrl?.trim() || '/images/phones/iphone-16-pro.jpg';

  runImmediateTx((db) => {
    db.prepare(
      `INSERT INTO products (id, category_id, name, slug, description, specs_json, image_url, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      productId,
      body.categoryId,
      body.name!.trim(),
      body.slug!.trim().toLowerCase(),
      body.description?.trim() || '',
      JSON.stringify(body.specs || {}),
      defaultImg,
      body.isFeatured ? 1 : 0
    );

    const insertVar = db.prepare(
      `INSERT INTO product_variants (id, product_id, sku, color, color_hex, ram, storage, price, original_price, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const v of body.variants!) {
      insertVar.run(
        `var-${crypto.randomUUID().slice(0, 8)}`,
        productId,
        v.sku.trim(),
        v.color.trim(),
        v.colorHex || '#1e293b',
        v.ram.trim(),
        v.storage.trim(),
        Number(v.price),
        v.originalPrice ? Number(v.originalPrice) : null,
        Math.max(0, Number(v.stock)),
        v.imageUrl?.trim() || defaultImg
      );
    }
  });

  await invalidateProductCaches([productId]);
  return c.json({ id: productId }, 201);
});

adminRoutes.put('/products/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req
    .json<{
      name?: string;
      description?: string;
      isFeatured?: boolean;
      isActive?: boolean;
    }>()
    .catch(() => null);

  if (!body) return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  getDb()
    .prepare(
      `UPDATE products
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           is_featured = COALESCE(?, is_featured),
           is_active = COALESCE(?, is_active),
           updated_at = datetime('now')
       WHERE id = ?`
    )
    .run(
      body.name?.trim() ?? null,
      body.description?.trim() ?? null,
      body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : null,
      body.isActive !== undefined ? (body.isActive ? 1 : 0) : null,
      id
    );

  await invalidateProductCaches([id]);
  return c.json({ message: 'Đã cập nhật sản phẩm.' });
});

adminRoutes.delete('/products/:id', async (c) => {
  const id = c.req.param('id');
  getDb()
    .prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?")
    .run(id);
  await invalidateProductCaches([id]);
  return c.json({ message: 'Đã ẩn sản phẩm.' });
});

adminRoutes.patch('/variants/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req
    .json<{ price?: number; originalPrice?: number | null; stock?: number; imageUrl?: string | null }>()
    .catch(() => null);
  if (!body) return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  const db = getDb();
  const variant = db
    .prepare('SELECT product_id, price FROM product_variants WHERE id = ?')
    .get(id) as { product_id: string; price: number } | undefined;
  if (!variant) return c.json({ error: 'Không tìm thấy phiên bản.' }, 404);

  if (body.stock !== undefined && body.stock < 0) {
    return c.json({ error: 'Tồn kho không được nhỏ hơn 0.' }, 400);
  }

  const nextPrice = body.price !== undefined ? Number(body.price) : variant.price;
  if (
    body.originalPrice !== undefined &&
    body.originalPrice !== null &&
    Number(body.originalPrice) < nextPrice
  ) {
    return c.json({ error: 'Giá gốc phải lớn hơn hoặc bằng giá bán.' }, 400);
  }

  db.prepare(
    `UPDATE product_variants
     SET price = COALESCE(?, price),
         original_price = COALESCE(?, original_price),
         stock = COALESCE(?, stock),
         image_url = COALESCE(?, image_url)
     WHERE id = ?`
  ).run(
    body.price !== undefined ? Number(body.price) : null,
    body.originalPrice !== undefined
      ? body.originalPrice === null
        ? null
        : Number(body.originalPrice)
      : null,
    body.stock !== undefined ? Number(body.stock) : null,
    body.imageUrl !== undefined ? body.imageUrl?.trim() || null : null,
    id
  );

  await invalidateProductCaches([variant.product_id]);
  return c.json({ message: 'Đã cập nhật phiên bản.' });
});

adminRoutes.get('/orders', async (c) => {
  const db = getDb();
  const status = c.req.query('status');
  const sql = status
    ? 'SELECT o.*, u.email AS user_email FROM orders o JOIN users u ON o.user_id = u.id WHERE o.status = ? ORDER BY o.created_at DESC'
    : 'SELECT o.*, u.email AS user_email FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC';

  const rows = (status ? db.prepare(sql).all(status) : db.prepare(sql).all()) as Array<{
    id: string;
  }>;

  if (rows.length === 0) return c.json({ orders: [] });

  const ids = rows.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const items = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`)
    .all(...ids) as Array<{ order_id: string }>;

  const byOrder = new Map<string, unknown[]>();
  for (const it of items) {
    const arr = byOrder.get(it.order_id) || [];
    arr.push(it);
    byOrder.set(it.order_id, arr);
  }

  return c.json({
    orders: rows.map((o) => ({
      ...o,
      items: byOrder.get(o.id) || [],
    })),
  });
});

adminRoutes.patch('/orders/:id/status', async (c) => {
  const orderId = c.req.param('id');
  const body = await c.req.json<{ status?: string }>().catch(() => null);
  const nextStatus = body?.status;

  const allowed = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'];
  if (!nextStatus || !allowed.includes(nextStatus)) {
    return c.json({ error: 'Trạng thái đơn hàng không hợp lệ.' }, 400);
  }

  const db = getDb();
  const order = db
    .prepare('SELECT id, status FROM orders WHERE id = ?')
    .get(orderId) as { id: string; status: string } | undefined;
  if (!order) return c.json({ error: 'Không tìm thấy đơn hàng.' }, 404);

  if (order.status === 'CANCELLED' && nextStatus !== 'CANCELLED') {
    return c.json({ error: 'Không thể khôi phục đơn hàng đã hủy.' }, 400);
  }

  if (nextStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
    const productIds = runImmediateTx((txDb) => {
      const upd = txDb
        .prepare(
          "UPDATE orders SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ? AND status != 'CANCELLED'"
        )
        .run(orderId);
      if (upd.changes === 0) return [] as string[];

      const items = txDb
        .prepare(
          `SELECT oi.variant_id, oi.quantity, v.product_id
           FROM order_items oi
           JOIN product_variants v ON oi.variant_id = v.id
           WHERE oi.order_id = ?`
        )
        .all(orderId) as Array<{ variant_id: string; quantity: number; product_id: string }>;

      const restoreStmt = txDb.prepare(
        'UPDATE product_variants SET stock = stock + ? WHERE id = ?'
      );
      const pids: string[] = [];
      for (const item of items) {
        restoreStmt.run(item.quantity, item.variant_id);
        pids.push(item.product_id);
      }
      return pids;
    });
    await invalidateProductCaches(productIds);
  } else {
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextStatus,
      orderId
    );
  }

  return c.json({ message: 'Đã cập nhật trạng thái đơn hàng.', orderId, status: nextStatus });
});
