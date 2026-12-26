import { Redis } from 'ioredis';

let redisClient: Redis | null = null;

export function initRedis(redisUrl: string): Redis {
  if (redisClient) return redisClient;

  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    connectTimeout: 2000,
    enableReadyCheck: true,
    retryStrategy(times: number) {
      return Math.min(times * 250, 2000);
    },
  });

  client.on('error', (err: Error) => {
    console.error('[Redis] error:', err.message);
  });

  redisClient = client;
  return client;
}

export function getRedis(): Redis {
  if (!redisClient) {
    throw new Error('Redis client has not been initialized.');
  }
  return redisClient;
}

export async function cacheGet(key: string): Promise<string | null> {
  try {
    return await getRedis().get(key);
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: string, ttlSeconds: number): Promise<void> {
  try {
    await getRedis().set(key, value, 'EX', ttlSeconds);
  } catch {
    // Non-fatal if cache write fails
  }
}

export async function cacheDel(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await getRedis().del(...keys);
  } catch {
    // Non-fatal if cache delete fails
  }
}

export async function checkRedisHealth(): Promise<boolean> {
  try {
    const res = await getRedis().ping();
    return res === 'PONG';
  } catch {
    return false;
  }
}

const RATE_LIMIT_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
end
local ttl = redis.call('TTL', KEYS[1])
if ttl < 0 then
  ttl = tonumber(ARGV[1])
  redis.call('EXPIRE', KEYS[1], ttl)
end
return {current, ttl}
`;

export async function incrementRateLimit(
  key: string,
  windowSeconds: number
): Promise<{ count: number; ttl: number } | null> {
  try {
    const res = (await getRedis().eval(RATE_LIMIT_LUA, 1, key, String(windowSeconds))) as [
      number,
      number,
    ];
    return { count: Number(res[0]), ttl: Math.max(1, Number(res[1])) };
  } catch {
    return null;
  }
}
