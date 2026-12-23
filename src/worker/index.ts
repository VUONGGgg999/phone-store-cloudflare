import { Hono } from 'hono';
import { securityHeaders } from './middleware';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { orderRoutes } from './routes/orders';
import { productRoutes } from './routes/products';
import type { AppVariables, Env } from './types';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

app.use('/api/*', securityHeaders);

app.get('/api/health', async (c) => {
  let dbStatus = 'ok';
  let kvStatus = 'ok';
  try {
    await c.env.DB.prepare('SELECT 1 AS ok').first();
  } catch {
    dbStatus = 'error';
  }
  try {
    await c.env.CACHE_KV.get('health:ping');
  } catch {
    kvStatus = 'error';
  }

  const healthy = dbStatus === 'ok' && kvStatus === 'ok';
  return c.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: 'phone-store-cloudflare',
      version: c.env.APP_VERSION || '1.0.0',
      environment: c.env.ENVIRONMENT || 'production',
      checks: {
        d1: dbStatus,
        kv: kvStatus,
      },
      timestamp: new Date().toISOString(),
    },
    healthy ? 200 : 503
  );
});

app.get('/api/config', (c) => {
  return c.json({
    turnstileSiteKey: c.env.TURNSTILE_SITE_KEY,
  });
});

app.route('/api/auth', authRoutes);
app.route('/api/products', productRoutes);
app.route('/api/orders', orderRoutes);
app.route('/api/admin', adminRoutes);

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'Endpoint không tồn tại.' }, 404);
  }
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error('Unhandled Worker error:', err);
  return c.json({ error: 'Lỗi hệ thống nội bộ. Vui lòng thử lại sau.' }, 500);
});

export default app;
