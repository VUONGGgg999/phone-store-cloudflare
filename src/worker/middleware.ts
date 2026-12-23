import type { Context, Next } from 'hono';
import { verifyJwt } from './security';
import type { AppVariables, Env } from './types';

type HonoContext = Context<{ Bindings: Env; Variables: AppVariables }>;

/**
 * Security headers applied to all API responses.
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

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

/**
 * In-isolate fixed-window rate limiter keyed by group + CF-Connecting-IP.
 * Bypasses only when a valid X-Loadtest-Key matches env.K6_LOADTEST_BYPASS_KEY.
 */
export function rateLimit(group: 'auth_order' | 'read', maxRequests: number, windowSeconds = 60) {
  return async (c: HonoContext, next: Next) => {
    const loadtestKey = c.req.header('X-Loadtest-Key');
    if (
      c.env.K6_LOADTEST_BYPASS_KEY &&
      loadtestKey &&
      loadtestKey === c.env.K6_LOADTEST_BYPASS_KEY
    ) {
      return next();
    }

    const ip =
      c.req.header('CF-Connecting-IP') ||
      c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
      '127.0.0.1';
    const now = Date.now();
    const key = `${group}:${ip}`;

    // Periodic lightweight cleanup to keep map bounded
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }

    let bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowSeconds * 1000 };
      rateBuckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, maxRequests - bucket.count);
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    c.header('X-RateLimit-Limit', String(maxRequests));
    c.header('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > maxRequests) {
      c.header('Retry-After', String(retryAfter));
      return c.json(
        {
          error: 'Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
          retryAfter,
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
  const user = await verifyJwt(token, c.env.JWT_SECRET);
  if (!user) {
    return c.json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }, 401);
  }
  c.set('user', user);
  await next();
}

export async function requireAdmin(c: HonoContext, next: Next) {
  const user = c.get('user');
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Bạn không có quyền truy cập chức năng quản trị.' }, 403);
  }
  await next();
}
