import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { checkSqliteHealth, getDb, initDatabase } from './db.js';
import { getConfig } from './env.js';
import { securityHeaders } from './middleware.js';
import { checkRedisHealth, getRedis, initRedis } from './redis.js';
import { adminRoutes } from './routes/admin.js';
import { authRoutes } from './routes/auth.js';
import { orderRoutes } from './routes/orders.js';
import { productRoutes } from './routes/products.js';
import type { AppVariables } from './types.js';

const config = getConfig();

if (!config.jwtSecret) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

initDatabase(config.databasePath, config.migrationsDir);
initRedis(config.redisUrl);

const distDir = path.resolve(process.cwd(), 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

const app = new Hono<{ Variables: AppVariables }>();

app.use('*', securityHeaders);

app.get('/api/health', async (c) => {
  const sqliteOk = checkSqliteHealth();
  const redisOk = await checkRedisHealth();
  const healthy = sqliteOk && redisOk;

  return c.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: 'phone-store-vps',
      runtime: 'VPS Docker (Node.js)',
      database: sqliteOk ? 'SQLite OK' : 'SQLite ERROR',
      cache: redisOk ? 'Redis OK' : 'Redis ERROR',
      version: config.appVersion,
      environment: config.environment,
      checks: {
        sqlite: sqliteOk ? 'ok' : 'error',
        redis: redisOk ? 'ok' : 'error',
      },
      timestamp: new Date().toISOString(),
    },
    healthy ? 200 : 503
  );
});

app.get('/api/config', (c) => {
  return c.json({
    turnstileSiteKey: config.turnstileSiteKey,
  });
});

app.route('/api/auth', authRoutes);
app.route('/api/products', productRoutes);
app.route('/api/orders', orderRoutes);
app.route('/api/admin', adminRoutes);

app.all('/api/*', (c) => {
  return c.json({ error: 'Endpoint không tồn tại.' }, 404);
});

app.use('*', serveStatic({ root: './dist' }));

app.get('*', (c) => {
  if (
    c.req.path.startsWith('/images/') ||
    c.req.path.startsWith('/assets/')
  ) {
    return c.notFound();
  }
  if (!fs.existsSync(indexHtmlPath)) {
    return c.text('Frontend dist/index.html not built yet. Run npm run build.', 503);
  }
  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  return c.html(html);
});

app.onError((err, c) => {
  console.error('Unhandled server error:', err);
  return c.json({ error: 'Lỗi hệ thống nội bộ. Vui lòng thử lại sau.' }, 500);
});

const server = serve(
  {
    fetch: app.fetch,
    port: config.port,
    hostname: '0.0.0.0',
  },
  (info) => {
    console.log(
      `[VuongMobile] Node.js server listening on http://0.0.0.0:${info.port} (${config.environment})`
    );
  }
);

function shutdown(signal: string) {
  console.log(`[VuongMobile] Received ${signal}, closing connections...`);
  server.close(() => {
    try {
      getDb().close();
    } catch {
      // Ignore
    }
    try {
      getRedis().disconnect();
    } catch {
      // Ignore
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
