import { Hono } from 'hono';
import { invalidateProductCaches } from '../cache';
import { rateLimit, requireAuth } from '../middleware';
import { verifyTurnstile } from '../security';
import type { AppVariables, Env } from '../types';

export const orderRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

orderRoutes.use('*', requireAuth);

interface OrderItemInput {
  variantId: string;
  quantity: number;
}

orderRoutes.post('/', rateLimit('auth_order', 10, 60), async (c) => {
  const user = c.get('user');
  if (user.role === 'admin') {
    return c.json({ error: 'Tài khoản quản trị viên không được phép đặt hàng' }, 403);
  }
  const body = await c.req.json<{
    shippingName?: string;
    shippingPhone?: string;
    shippingAddress?: string;
    note?: string;
    items?: OrderItemInput[];
    turnstileToken?: string;
    idempotencyKey?: string;
  }>().catch(() => null);

  const idempotencyKey = (c.req.header('Idempotency-Key') || body?.idempotencyKey || '').trim();
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return c.json({ error: 'Thiếu Idempotency-Key hợp lệ.' }, 400);
  }

  // 1. Check idempotency key BEFORE Turnstile/stock so retries return the exact original order
  const existingIdem = await c.env.DB.prepare(
    'SELECT response_json FROM idempotency_keys WHERE key = ? AND user_id = ?'
  )
    .bind(idempotencyKey, user.sub)
    .first<{ response_json: string }>();

  if (existingIdem) {
    c.header('X-Idempotent-Replay', 'true');
    return c.json(JSON.parse(existingIdem.response_json), 200);
  }

  if (
    !body ||
    !body.shippingName?.trim() ||
    !body.shippingPhone?.trim() ||
    !body.shippingAddress?.trim() ||
    !Array.isArray(body.items) ||
    body.items.length === 0
  ) {
    return c.json({ error: 'Vui lòng nhập đầy đủ thông tin giao hàng và sản phẩm.' }, 400);
  }

  const tsCheck = await verifyTurnstile(
    body.turnstileToken,
    c.req.header('CF-Connecting-IP') || null,
    c.env,
    c.req.header('X-Loadtest-Key')
  );
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.error }, 400);
  }

  // Merge duplicate variantIds in the same request
  const merged = new Map<string, number>();
  for (const item of body.items) {
    const qty = Math.floor(Number(item.quantity));
    if (!item.variantId || !Number.isFinite(qty) || qty <= 0 || qty > 20) {
      return c.json({ error: 'Số lượng sản phẩm không hợp lệ (1-20).' }, 400);
    }
    merged.set(item.variantId, (merged.get(item.variantId) || 0) + qty);
  }

  const variantIds = Array.from(merged.keys());
  const placeholders = variantIds.map(() => '?').join(',');
  const variantRows = await c.env.DB.prepare(
    `SELECT v.id, v.product_id, v.color, v.ram, v.storage, v.price, v.stock, p.name AS product_name
     FROM product_variants v
     JOIN products p ON v.product_id = p.id
     WHERE v.id IN (${placeholders}) AND p.is_active = 1`
  )
    .bind(...variantIds)
    .all<{
      id: string;
      product_id: string;
      color: string;
      ram: string;
      storage: string;
      price: number;
      stock: number;
      product_name: string;
    }>();

  if (variantRows.results.length !== variantIds.length) {
    return c.json({ error: 'Một hoặc nhiều phiên bản sản phẩm không tồn tại.' }, 404);
  }

  const variantMap = new Map(variantRows.results.map((v) => [v.id, v]));
  let totalAmount = 0;
  const affectedProductIds: string[] = [];

  for (const [vid, qty] of merged.entries()) {
    const v = variantMap.get(vid)!;
    if (v.stock < qty) {
      return c.json(
        { error: `Sản phẩm "${v.product_name} (${v.color} - ${v.ram}/${v.storage})" không đủ tồn kho (còn ${v.stock}).` },
        409
      );
    }
    totalAmount += v.price * qty;
    affectedProductIds.push(v.product_id);
  }

  const orderId = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const orderPayload = {
    order: {
      id: orderId,
      status: 'PENDING',
      total_amount: totalAmount,
      shipping_name: body.shippingName.trim(),
      shipping_phone: body.shippingPhone.trim(),
      shipping_address: body.shippingAddress.trim(),
      note: body.note?.trim() || null,
      idempotency_key: idempotencyKey,
      items: Array.from(merged.entries()).map(([vid, qty]) => {
        const v = variantMap.get(vid)!;
        return {
          variant_id: vid,
          product_name: v.product_name,
          variant_label: `${v.color} • ${v.ram}/${v.storage}`,
          unit_price: v.price,
          quantity: qty,
        };
      }),
    },
  };
  const responseJson = JSON.stringify(orderPayload);

  // Atomic batch:
  // UPDATE stock = stock - ? relies on CHECK (stock >= 0) so any concurrent race
  // that would go negative raises SQLITE_CONSTRAINT and rolls back the entire batch!
  const statements: D1PreparedStatement[] = [];

  for (const [vid, qty] of merged.entries()) {
    statements.push(
      c.env.DB.prepare('UPDATE product_variants SET stock = stock - ? WHERE id = ?').bind(qty, vid)
    );
  }

  statements.push(
    c.env.DB.prepare(
      `INSERT INTO orders (id, user_id, status, total_amount, shipping_name, shipping_phone, shipping_address, note, idempotency_key)
       VALUES (?, ?, 'PENDING', ?, ?, ?, ?, ?, ?)`
    ).bind(
      orderId,
      user.sub,
      totalAmount,
      body.shippingName.trim(),
      body.shippingPhone.trim(),
      body.shippingAddress.trim(),
      body.note?.trim() || null,
      idempotencyKey
    )
  );

  for (const [vid, qty] of merged.entries()) {
    const v = variantMap.get(vid)!;
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO order_items (id, order_id, variant_id, product_name, variant_label, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        `oi-${crypto.randomUUID()}`,
        orderId,
        vid,
        v.product_name,
        `${v.color} • ${v.ram}/${v.storage}`,
        v.price,
        qty
      )
    );
  }

  statements.push(
    c.env.DB.prepare(
      'INSERT INTO idempotency_keys (key, user_id, order_id, response_json) VALUES (?, ?, ?, ?)'
    ).bind(idempotencyKey, user.sub, orderId, responseJson)
  );

  try {
    await c.env.DB.batch(statements);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('CHECK') || msg.includes('CONSTRAINT') || msg.includes('UNIQUE')) {
      // Could be a concurrent idempotency race or stock exhaustion
      const replay = await c.env.DB.prepare(
        'SELECT response_json FROM idempotency_keys WHERE key = ? AND user_id = ?'
      )
        .bind(idempotencyKey, user.sub)
        .first<{ response_json: string }>();
      if (replay) {
        c.header('X-Idempotent-Replay', 'true');
        return c.json(JSON.parse(replay.response_json), 200);
      }
      return c.json({ error: 'Sản phẩm vừa hết hàng trong lúc xử lý. Vui lòng thử lại.' }, 409);
    }
    throw err;
  }

  await invalidateProductCaches(c.env, affectedProductIds);
  return c.json(orderPayload, 201);
});

orderRoutes.get('/', async (c) => {
  const user = c.get('user');
  const ordersRes = await c.env.DB.prepare(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC'
  )
    .bind(user.sub)
    .all<{ id: string }>();

  if (ordersRes.results.length === 0) {
    return c.json({ orders: [] });
  }

  const orderIds = ordersRes.results.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');
  const itemsRes = await c.env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`
  )
    .bind(...orderIds)
    .all<{ order_id: string }>();

  const itemsByOrder = new Map<string, unknown[]>();
  for (const item of itemsRes.results) {
    const arr = itemsByOrder.get(item.order_id) || [];
    arr.push(item);
    itemsByOrder.set(item.order_id, arr);
  }

  const orders = ordersRes.results.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) || [],
  }));
  return c.json({ orders });
});

orderRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const orderId = c.req.param('id');
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .bind(orderId, user.sub)
    .first();

  if (!order) {
    return c.json({ error: 'Không tìm thấy đơn hàng.' }, 404);
  }

  const items = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?')
    .bind(orderId)
    .all();

  return c.json({ order: { ...order, items: items.results } });
});

orderRoutes.post('/:id/cancel', async (c) => {
  const user = c.get('user');
  const orderId = c.req.param('id');

  const order = await c.env.DB.prepare('SELECT id, status FROM orders WHERE id = ? AND user_id = ?')
    .bind(orderId, user.sub)
    .first<{ id: string; status: string }>();

  if (!order) {
    return c.json({ error: 'Không tìm thấy đơn hàng.' }, 404);
  }
  if (order.status !== 'PENDING') {
    return c.json({ error: 'Chỉ có thể hủy đơn hàng đang ở trạng thái PENDING.' }, 400);
  }

  const itemsRes = await c.env.DB.prepare(
    `SELECT oi.variant_id, oi.quantity, v.product_id
     FROM order_items oi
     JOIN product_variants v ON oi.variant_id = v.id
     WHERE oi.order_id = ?`
  )
    .bind(orderId)
    .all<{ variant_id: string; quantity: number; product_id: string }>();

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      "UPDATE orders SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ? AND status = 'PENDING'"
    ).bind(orderId),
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

  return c.json({ message: 'Đã hủy đơn hàng và hoàn trả tồn kho.', orderId, status: 'CANCELLED' });
});
