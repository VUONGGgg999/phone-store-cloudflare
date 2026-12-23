import { Hono } from 'hono';
import { invalidateProductCaches } from '../cache';
import { requireAdmin, requireAuth } from '../middleware';
import type { AppVariables, Env } from '../types';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

adminRoutes.use('*', requireAuth, requireAdmin);

adminRoutes.get('/stats', async (c) => {
  const [revenueRow, countRow, statusRes, topProductsRes, brandRevenueRes, lowStockRes] = await Promise.all([
    c.env.DB.prepare(
      "SELECT COALESCE(SUM(total_amount), 0) AS total_revenue, COUNT(*) AS valid_orders FROM orders WHERE status != 'CANCELLED'"
    ).first<{ total_revenue: number; valid_orders: number }>(),
    c.env.DB.prepare(
      'SELECT (SELECT COUNT(*) FROM products WHERE is_active = 1) AS total_products, (SELECT COUNT(*) FROM product_variants) AS total_variants'
    ).first<{ total_products: number; total_variants: number }>(),
    c.env.DB.prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status').all<{
      status: string;
      count: number;
    }>(),
    c.env.DB.prepare(
      `SELECT oi.product_name, SUM(oi.quantity) AS total_sold, SUM(oi.unit_price * oi.quantity) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status != 'CANCELLED'
       GROUP BY oi.product_name
       ORDER BY revenue DESC
       LIMIT 6`
    ).all(),
    c.env.DB.prepare(
      `SELECT c.name AS brand_name, COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue, COALESCE(SUM(oi.quantity), 0) AS units_sold
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN product_variants v ON v.product_id = p.id
       LEFT JOIN order_items oi ON oi.variant_id = v.id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 'CANCELLED'
       GROUP BY c.id
       ORDER BY revenue DESC`
    ).all(),
    c.env.DB.prepare(
      `SELECT v.id, v.sku, v.color, v.ram, v.storage, v.stock, p.name AS product_name
       FROM product_variants v
       JOIN products p ON v.product_id = p.id
       WHERE v.stock <= 5 AND p.is_active = 1
       ORDER BY v.stock ASC
       LIMIT 12`
    ).all(),
  ]);

  return c.json({
    totalRevenue: revenueRow?.total_revenue ?? 0,
    validOrders: revenueRow?.valid_orders ?? 0,
    totalProducts: countRow?.total_products ?? 0,
    totalVariants: countRow?.total_variants ?? 0,
    ordersByStatus: statusRes.results,
    topProducts: topProductsRes.results,
    brandRevenue: brandRevenueRes.results,
    lowStockVariants: lowStockRes.results,
  });
});

// Categories CRUD
adminRoutes.post('/categories', async (c) => {
  const body = await c.req.json<{ name?: string; slug?: string; description?: string }>().catch(() => null);
  if (!body?.name?.trim() || !body?.slug?.trim()) {
    return c.json({ error: 'Vui lòng nhập tên và slug danh mục.' }, 400);
  }
  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare('INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)')
    .bind(id, body.name.trim(), body.slug.trim().toLowerCase(), body.description?.trim() || null)
    .run();
  await invalidateProductCaches(c.env);
  return c.json({ id, name: body.name.trim(), slug: body.slug.trim().toLowerCase() }, 201);
});

// Products CRUD
adminRoutes.get('/products', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p
     JOIN categories c ON p.category_id = c.id
     ORDER BY p.created_at DESC`
  ).all<{ id: string; specs_json: string }>();

  const variantsRes = await c.env.DB.prepare('SELECT * FROM product_variants ORDER BY price ASC').all<{
    product_id: string;
  }>();

  const byProduct = new Map<string, unknown[]>();
  for (const v of variantsRes.results) {
    const arr = byProduct.get(v.product_id) || [];
    arr.push(v);
    byProduct.set(v.product_id, arr);
  }

  return c.json({
    products: res.results.map((p) => ({
      ...p,
      specs: JSON.parse(p.specs_json),
      variants: byProduct.get(p.id) || [],
    })),
  });
});

adminRoutes.post('/products', async (c) => {
  const body = await c.req.json<{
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
  }>().catch(() => null);

  if (!body?.categoryId || !body?.name?.trim() || !body?.slug?.trim() || !body.variants?.length) {
    return c.json({ error: 'Thiếu thông tin sản phẩm hoặc phiên bản.' }, 400);
  }

  const productId = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const defaultImg = body.imageUrl?.trim() || '/images/phones/iphone-16-pro.jpg';
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO products (id, category_id, name, slug, description, specs_json, image_url, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).bind(
      productId,
      body.categoryId,
      body.name.trim(),
      body.slug.trim().toLowerCase(),
      body.description?.trim() || '',
      JSON.stringify(body.specs || {}),
      defaultImg,
      body.isFeatured ? 1 : 0
    ),
  ];

  for (const v of body.variants) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO product_variants (id, product_id, sku, color, color_hex, ram, storage, price, original_price, stock, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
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
      )
    );
  }

  await c.env.DB.batch(stmts);
  await invalidateProductCaches(c.env, [productId]);
  return c.json({ id: productId }, 201);
});

adminRoutes.put('/products/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<{
    name?: string;
    description?: string;
    isFeatured?: boolean;
    isActive?: boolean;
  }>().catch(() => null);

  if (!body) return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  await c.env.DB.prepare(
    `UPDATE products
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         is_featured = COALESCE(?, is_featured),
         is_active = COALESCE(?, is_active),
         updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      body.name?.trim() ?? null,
      body.description?.trim() ?? null,
      body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : null,
      body.isActive !== undefined ? (body.isActive ? 1 : 0) : null,
      id
    )
    .run();

  await invalidateProductCaches(c.env, [id]);
  return c.json({ message: 'Đã cập nhật sản phẩm.' });
});

adminRoutes.delete('/products/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?")
    .bind(id)
    .run();
  await invalidateProductCaches(c.env, [id]);
  return c.json({ message: 'Đã ẩn sản phẩm.' });
});

adminRoutes.patch('/variants/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req
    .json<{ price?: number; originalPrice?: number | null; stock?: number; imageUrl?: string | null }>()
    .catch(() => null);
  if (!body) return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  const variant = await c.env.DB.prepare('SELECT product_id, price FROM product_variants WHERE id = ?')
    .bind(id)
    .first<{ product_id: string; price: number }>();
  if (!variant) return c.json({ error: 'Không tìm thấy phiên bản.' }, 404);

  if (body.stock !== undefined && body.stock < 0) {
    return c.json({ error: 'Tồn kho không được nhỏ hơn 0.' }, 400);
  }

  const nextPrice = body.price !== undefined ? Number(body.price) : variant.price;
  if (body.originalPrice !== undefined && body.originalPrice !== null && Number(body.originalPrice) < nextPrice) {
    return c.json({ error: 'Giá gốc phải lớn hơn hoặc bằng giá bán.' }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE product_variants
     SET price = COALESCE(?, price),
         original_price = COALESCE(?, original_price),
         stock = COALESCE(?, stock),
         image_url = COALESCE(?, image_url)
     WHERE id = ?`
  )
    .bind(
      body.price !== undefined ? Number(body.price) : null,
      body.originalPrice !== undefined ? (body.originalPrice === null ? null : Number(body.originalPrice)) : null,
      body.stock !== undefined ? Number(body.stock) : null,
      body.imageUrl !== undefined ? body.imageUrl?.trim() || null : null,
      id
    )
    .run();

  await invalidateProductCaches(c.env, [variant.product_id]);
  return c.json({ message: 'Đã cập nhật phiên bản.' });
});

// Orders Management
adminRoutes.get('/orders', async (c) => {
  const status = c.req.query('status');
  const sql = status
    ? `SELECT o.*, u.email AS user_email FROM orders o JOIN users u ON o.user_id = u.id WHERE o.status = ? ORDER BY o.created_at DESC`
    : `SELECT o.*, u.email AS user_email FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC`;

  const res = status
    ? await c.env.DB.prepare(sql).bind(status).all<{ id: string }>()
    : await c.env.DB.prepare(sql).all<{ id: string }>();

  if (res.results.length === 0) return c.json({ orders: [] });

  const ids = res.results.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const itemsRes = await c.env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`)
    .bind(...ids)
    .all<{ order_id: string }>();

  const byOrder = new Map<string, unknown[]>();
  for (const it of itemsRes.results) {
    const arr = byOrder.get(it.order_id) || [];
    arr.push(it);
    byOrder.set(it.order_id, arr);
  }

  return c.json({
    orders: res.results.map((o) => ({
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

  const order = await c.env.DB.prepare('SELECT id, status FROM orders WHERE id = ?')
    .bind(orderId)
    .first<{ id: string; status: string }>();
  if (!order) return c.json({ error: 'Không tìm thấy đơn hàng.' }, 404);

  if (order.status === 'CANCELLED' && nextStatus !== 'CANCELLED') {
    return c.json({ error: 'Không thể khôi phục đơn hàng đã hủy.' }, 400);
  }

  if (nextStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
    const itemsRes = await c.env.DB.prepare(
      `SELECT oi.variant_id, oi.quantity, v.product_id
       FROM order_items oi
       JOIN product_variants v ON oi.variant_id = v.id
       WHERE oi.order_id = ?`
    )
      .bind(orderId)
      .all<{ variant_id: string; quantity: number; product_id: string }>();

    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare("UPDATE orders SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ?").bind(
        orderId
      ),
    ];
    const productIds: string[] = [];
    for (const item of itemsRes.results) {
      stmts.push(
        c.env.DB.prepare('UPDATE product_variants SET stock = stock + ? WHERE id = ?').bind(
          item.quantity,
          item.variant_id
        )
      );
      productIds.push(item.product_id);
    }
    await c.env.DB.batch(stmts);
    await invalidateProductCaches(c.env, productIds);
  } else {
    await c.env.DB.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextStatus, orderId)
      .run();
  }

  return c.json({ message: 'Đã cập nhật trạng thái đơn hàng.', orderId, status: nextStatus });
});
