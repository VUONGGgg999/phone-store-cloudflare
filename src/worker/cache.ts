import type { Env } from './types';

const PRODUCT_VERSION_KEY = 'v4:cache:products:version';

export async function getProductsCacheVersion(kv: KVNamespace): Promise<string> {
  const ver = await kv.get(PRODUCT_VERSION_KEY);
  return ver || '4';
}

export async function invalidateProductCaches(env: Env, productIds: string[] = []): Promise<void> {
  const ops: Promise<unknown>[] = [
    env.CACHE_KV.delete('v4:cache:products:featured'),
    env.CACHE_KV.put(PRODUCT_VERSION_KEY, String(Date.now()), { expirationTtl: 86400 }),
  ];
  for (const pid of new Set(productIds)) {
    ops.push(env.CACHE_KV.delete(`v4:cache:product:${pid}`));
  }
  await Promise.allSettled(ops);
}
