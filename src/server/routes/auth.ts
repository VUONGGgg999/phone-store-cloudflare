import crypto from 'node:crypto';
import { Hono } from 'hono';
import { getDb } from '../db.js';
import { getConfig } from '../env.js';
import { getClientIp, rateLimit, requireAuth } from '../middleware.js';
import { createJwt, hashPassword, verifyPassword, verifyTurnstile } from '../security.js';
import type { AppVariables } from '../types.js';

export const authRoutes = new Hono<{ Variables: AppVariables }>();

authRoutes.post('/register', rateLimit('auth_order', 10, 60), async (c) => {
  const body = await c.req
    .json<{
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
      address?: string;
      turnstileToken?: string;
    }>()
    .catch(() => null);

  if (!body || !body.email || !body.password || !body.fullName) {
    return c.json({ error: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' }, 400);
  }

  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Email không hợp lệ.' }, 400);
  }
  if (body.password.length < 6) {
    return c.json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' }, 400);
  }

  const config = getConfig();
  const tsCheck = await verifyTurnstile(
    body.turnstileToken,
    getClientIp(c),
    config,
    c.req.header('X-Loadtest-Key')
  );
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.error }, 400);
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return c.json({ error: 'Email này đã được đăng ký.' }, 409);
  }

  const userId = `usr-${crypto.randomUUID()}`;
  const passwordHash = await hashPassword(body.password);

  db.prepare(
    'INSERT INTO users (id, email, password_hash, full_name, phone, address, role) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    userId,
    email,
    passwordHash,
    body.fullName.trim(),
    body.phone?.trim() || null,
    body.address?.trim() || null,
    'customer'
  );

  const user = {
    sub: userId,
    email,
    role: 'customer' as const,
    full_name: body.fullName.trim(),
  };
  const token = await createJwt(user, config.jwtSecret);

  return c.json(
    {
      token,
      user: {
        id: userId,
        email,
        full_name: user.full_name,
        phone: body.phone?.trim() || null,
        address: body.address?.trim() || null,
        role: 'customer',
      },
    },
    201
  );
});

authRoutes.post('/login', rateLimit('auth_order', 10, 60), async (c) => {
  const body = await c.req
    .json<{
      email?: string;
      password?: string;
      turnstileToken?: string;
    }>()
    .catch(() => null);

  if (!body || !body.email || !body.password) {
    return c.json({ error: 'Vui lòng nhập email và mật khẩu.' }, 400);
  }

  const config = getConfig();
  const tsCheck = await verifyTurnstile(
    body.turnstileToken,
    getClientIp(c),
    config,
    c.req.header('X-Loadtest-Key')
  );
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.error }, 400);
  }

  const email = body.email.trim().toLowerCase();
  const row = getDb()
    .prepare(
      'SELECT id, email, password_hash, full_name, phone, address, role FROM users WHERE email = ?'
    )
    .get(email) as
    | {
        id: string;
        email: string;
        password_hash: string;
        full_name: string;
        phone: string | null;
        address: string | null;
        role: 'customer' | 'admin';
      }
    | undefined;

  if (!row || !(await verifyPassword(body.password, row.password_hash))) {
    return c.json({ error: 'Email hoặc mật khẩu không chính xác.' }, 401);
  }

  const token = await createJwt(
    {
      sub: row.id,
      email: row.email,
      role: row.role,
      full_name: row.full_name,
    },
    config.jwtSecret
  );

  return c.json({
    token,
    user: {
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      phone: row.phone,
      address: row.address,
      role: row.role,
    },
  });
});

authRoutes.get('/me', requireAuth, async (c) => {
  const authUser = c.get('user');
  const row = getDb()
    .prepare('SELECT id, email, full_name, phone, address, role, created_at FROM users WHERE id = ?')
    .get(authUser.sub);

  if (!row) {
    return c.json({ error: 'Không tìm thấy tài khoản.' }, 404);
  }
  return c.json({ user: row });
});

authRoutes.put('/me', requireAuth, async (c) => {
  const authUser = c.get('user');
  const body = await c.req
    .json<{
      full_name?: string;
      phone?: string;
      address?: string;
    }>()
    .catch(() => null);

  if (!body || !body.full_name?.trim()) {
    return c.json({ error: 'Họ tên không được để trống.' }, 400);
  }

  const db = getDb();
  db.prepare('UPDATE users SET full_name = ?, phone = ?, address = ? WHERE id = ?').run(
    body.full_name.trim(),
    body.phone?.trim() || null,
    body.address?.trim() || null,
    authUser.sub
  );

  const updated = db
    .prepare('SELECT id, email, full_name, phone, address, role, created_at FROM users WHERE id = ?')
    .get(authUser.sub);

  return c.json({ user: updated });
});
