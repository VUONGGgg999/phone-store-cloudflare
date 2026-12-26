import crypto from 'node:crypto';
import { Hono } from 'hono';
import { invalidateProductCaches } from '../cache.js';
import { runImmediateTx, getDb } from '../db.js';
import { getConfig } from '../env.js';
import { getClientIp, rateLimit, requireAuth } from '../middleware.js';
import { verifyTurnstile } from '../security.js';
import type { AppVariables } from '../types.js';

export const orderRoutes = new Hono<{ Variables: AppVariables }>();

orderRoutes.use('*', requireAuth);

class HttpError extends Error {
  constructor(
    public readonly status: 400 | 403 | 404 | 409,
    message: string
  ) {
    super(message);
  }
}

interface VariantDetailRow {
  id: string;
  product_id: string;
  color: string;
  ram: string;
  storage: string;
  price: number;
  stock: number;
  product_name: string;
}

orderRoutes.post('/', rateLimit('auth_order', 10, 60), async (c) => {
  const user = c.get('user');
  if (user.role === 'admin') {
    return c.json({ error: 'Tài khoản quản trị viên không được phép đặt hàng' }, 403);
  }

  const idempotencyKey = c.req.header('Idempotency-Key')?.trim();
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return c.json({ error: 'Thiếu header Idempotency-Key hợp lệ.' }, 400);
  }

  const existingIdem = getDb()
    .prepare('SELECT response_json FROM idempotency_keys WHERE key = ? AND user_id = ?')
    .get(idempotencyKey, user.sub) as { response_json: string } | undefined;

  if (existingIdem) {
    c.header('X-Idempotent-Replay', 'true');
    return c.json(JSON.parse(existingIdem.response_json), 200);
  }

  const body = await c.req
    .json<{
      shippingName?: string;
      shippingPhone?: string;
      shippingAddress?: string;
      note?: string;
      turnstileToken?: string;
      items?: Array<{ variantId: string; quantity: number }>;
    }>()
    .catch(() => null);

  if (
    !body ||
    !body.shippingName?.trim() ||
    !body.shippingPhone?.trim() ||
    !body.shippingAddress?.trim() ||
    !Array.isArray(body.items) ||
    body.items.length === 0
  ) {
    return c.json({ error: 'Vui lòng nhập đầy đủ thông tin nhận hàng và giỏ hàng.' }, 400);
  }

  const tsCheck = await verifyTurnstile(
    body.turnstileToken,
    getClientIp(c),
    getConfig(),
    c.req.header('X-Loadtest-Key')
  );
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.error }, 400);
  }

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

  try {
    const txResult = runImmediateTx((db) => {
      const replayRow = db
        .prepare('SELECT response_json FROM idempotency_keys WHERE key = ? AND user_id = ?')
        .get(idempotencyKey, user.sub) as { response_json: string } | undefined;
      if (replayRow) {
        return {
          replay: true as const,
          payload: JSON.parse(replayRow.response_json),
          affectedProductIds: [] as string[],
        };
      }

      const variantRows = db
        .prepare(
          `SELECT v.id, v.product_id, v.color, v.ram, v.storage, v.price, v.stock, p.name AS product_name
           FROM product_variants v
           JOIN products p ON v.product_id = p.id
           WHERE v.id IN (${placeholders}) AND p.is_active = 1`
        )
        .all(...variantIds) as VariantDetailRow[];

      if (variantRows.length !== variantIds.length) {
        throw new HttpError(404, 'Một hoặc nhiều phiên bản sản phẩm không tồn tại.');
      }

      const variantMap = new Map(variantRows.map((v) => [v.id, v]));
      let totalAmount = 0;
      const affectedProductIds: string[] = [];

      // Atomic stock decrement inside BEGIN IMMEDIATE transaction
      const decStockStmt = db.prepare(
        'UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?'
      );

      for (const [vid, qty] of merged.entries()) {
        const v = variantMap.get(vid)!;
        const upd = decStockStmt.run(qty, vid, qty);
        if (upd.changes === 0) {
          throw new HttpError(
            409,
            `Sản phẩm "${v.product_name} (${v.color} - ${v.ram}/${v.storage})" không đủ tồn kho (còn ${v.stock}).`
          );
        }
        totalAmount += v.price * qty;
        affectedProductIds.push(v.product_id);
      }

      const orderId = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const shippingName = body.shippingName!.trim();
      const shippingPhone = body.shippingPhone!.trim();
      const shippingAddress = body.shippingAddress!.trim();
      const note = body.note?.trim() || null;

      const orderPayload = {
        order: {
          id: orderId,
          status: 'PENDING',
          total_amount: totalAmount,
          shipping_name: shippingName,
          shipping_phone: shippingPhone,
          shipping_address: shippingAddress,
          note,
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

      db.prepare(
        `INSERT INTO orders (id, user_id, status, total_amount, shipping_name, shipping_phone, shipping_address, note, idempotency_key)
         VALUES (?, ?, 'PENDING', ?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        user.sub,
        totalAmount,
        shippingName,
        shippingPhone,
        shippingAddress,
        note,
        idempotencyKey
      );

      const insertItemStmt = db.prepare(
        `INSERT INTO order_items (id, order_id, variant_id, product_name, variant_label, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const [vid, qty] of merged.entries()) {
        const v = variantMap.get(vid)!;
        insertItemStmt.run(
          `oi-${crypto.randomUUID()}`,
          orderId,
          vid,
          v.product_name,
          `${v.color} • ${v.ram}/${v.storage}`,
          v.price,
          qty
        );
      }

      db.prepare(
        'INSERT INTO idempotency_keys (key, user_id, order_id, response_json) VALUES (?, ?, ?, ?)'
      ).run(idempotencyKey, user.sub, orderId, responseJson);

      return { replay: false as const, payload: orderPayload, affectedProductIds };
    });

    if (txResult.replay) {
      c.header('X-Idempotent-Replay', 'true');
      return c.json(txResult.payload, 200);
    }

    await invalidateProductCaches(txResult.affectedProductIds);
    return c.json(txResult.payload, 201);
  } catch (err) {
    if (err instanceof HttpError) {
      return c.json({ error: err.message }, err.status);
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('CHECK') || msg.includes('CONSTRAINT') || msg.includes('UNIQUE')) {
      const replay = getDb()
        .prepare('SELECT response_json FROM idempotency_keys WHERE key = ? AND user_id = ?')
        .get(idempotencyKey, user.sub) as { response_json: string } | undefined;
      if (replay) {
        c.header('X-Idempotent-Replay', 'true');
        return c.json(JSON.parse(replay.response_json), 200);
      }
      return c.json({ error: 'Sản phẩm vừa hết hàng trong lúc xử lý. Vui lòng thử lại.' }, 409);
    }
    throw err;
  }
});

orderRoutes.get('/', async (c) => {
  const user = c.get('user');
  const db = getDb();
  const ordersRes = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(user.sub) as Array<{ id: string }>;

  if (ordersRes.length === 0) {
    return c.json({ orders: [] });
  }

  const orderIds = ordersRes.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');
  const itemsRes = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`)
    .all(...orderIds) as Array<{ order_id: string }>;

  const itemsByOrder = new Map<string, unknown[]>();
  for (const item of itemsRes) {
    const arr = itemsByOrder.get(item.order_id) || [];
    arr.push(item);
    itemsByOrder.set(item.order_id, arr);
  }

  const orders = ordersRes.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) || [],
  }));
  return c.json({ orders });
});

orderRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const orderId = c.req.param('id');
  const db = getDb();
  const order = db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(orderId, user.sub) as Record<string, unknown> | undefined;

  if (!order) {
    return c.json({ error: 'Không tìm thấy đơn hàng.' }, 404);
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  return c.json({ order: { ...order, items } });
});

orderRoutes.post('/:id/cancel', async (c) => {
  const user = c.get('user');
  const orderId = c.req.param('id');

  try {
    const productIds = runImmediateTx((db) => {
      const order = db
        .prepare('SELECT id, status FROM orders WHERE id = ? AND user_id = ?')
        .get(orderId, user.sub) as { id: string; status: string } | undefined;

      if (!order) {
        throw new HttpError(404, 'Không tìm thấy đơn hàng.');
      }
      if (order.status !== 'PENDING') {
        throw new HttpError(400, 'Chỉ có thể hủy đơn hàng đang ở trạng thái PENDING.');
      }

      const upd = db
        .prepare(
          "UPDATE orders SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ? AND user_id = ? AND status = 'PENDING'"
        )
        .run(orderId, user.sub);

      if (upd.changes === 0) {
        throw new HttpError(400, 'Đơn hàng đã thay đổi trạng thái.');
      }

      const items = db
        .prepare(
          `SELECT oi.variant_id, oi.quantity, v.product_id
           FROM order_items oi
           JOIN product_variants v ON oi.variant_id = v.id
           WHERE oi.order_id = ?`
        )
        .all(orderId) as Array<{ variant_id: string; quantity: number; product_id: string }>;

      const restoreStmt = db.prepare(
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
    return c.json({ message: 'Đã hủy đơn hàng và hoàn trả tồn kho.', orderId, status: 'CANCELLED' });
  } catch (err) {
    if (err instanceof HttpError) {
      return c.json({ error: err.message }, err.status);
    }
    throw err;
  }
});
