import type { Context, Next } from 'hono';
import { getConfig } from './env.js';
import { incrementRateLimit } from './redis.js';
import { verifyJwt } from './security.js';
import type { AppVariables } from './types.js';

type HonoContext = Context<{ Variables: AppVariables }>;

interface FallbackBucket {
  count: number;
  resetAt: number;
}

const fallbackBuckets = new Map<string, FallbackBucket>();

function fallbackRateLimit(key: string, windowSeconds: number): { count: number; ttl: number } {
  const now = Date.now();
  if (fallbackBuckets.size > 5000) {
    for (const [k, v] of fallbackBuckets) {
      if (v.resetAt <= now) fallbackBuckets.delete(k);
    }
  }
  let bucket = fallbackBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowSeconds * 1000 };
    fallbackBuckets.set(key, bucket);
  }
  bucket.count += 1;
  return {
    count: bucket.count,
    ttl: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

export function getClientIp(c: HonoContext): string {
  return (
    c.req.header('CF-Connecting-IP') ||
    c.req.header('X-Real-IP') ||
    c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
    '127.0.0.1'
  );
}

/**
 * Security headers applied to HTTP responses.
 */
export async function securityHeaders(c: HonoContext, next: Next) {
  await next();
  c.header(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com;"
  );
  c.header('X-Frame-Options', 'DENY');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
}

/**
 * Redis-backed fixed-window rate limiter keyed by group + client IP.
 * Falls back to an in-memory map if Redis is temporarily unavailable.
 */
export function rateLimit(group: 'auth_order' | 'read', maxRequests: number, windowSeconds = 60) {
  return async (c: HonoContext, next: Next) => {
    const config = getConfig();
    const loadtestKey = c.req.header('X-Loadtest-Key');
    if (
      config.k6LoadtestBypassKey &&
      loadtestKey &&
      loadtestKey === config.k6LoadtestBypassKey
    ) {
      return next();
    }

    const ip = getClientIp(c);
    const key = `rl:${group}:${ip}`;
    const result = (await incrementRateLimit(key, windowSeconds)) ?? fallbackRateLimit(key, windowSeconds);

    const remaining = Math.max(0, maxRequests - result.count);
    c.header('X-RateLimit-Limit', String(maxRequests));
    c.header('X-RateLimit-Remaining', String(remaining));

    if (result.count > maxRequests) {
      c.header('Retry-After', String(result.ttl));
      return c.json(
        {
          error: 'Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
          retryAfter: result.ttl,
        },
        429
      );
    }

    await next();
  };
}

export async function requireAuth(c: HonoContext, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401);
  }
  const token = authHeader.slice(7).trim();
  const user = await verifyJwt(token, getConfig().jwtSecret);
  if (!user) {
    return c.json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }, 401);
  }
  c.set('user', user);
  await next();
}

export async function requireAdmin(c: HonoContext, next: Next) {
  const user = c.get('user');
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Bạn không có quyền quản trị viên.' }, 403);
  }
  await next();
}
