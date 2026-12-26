import { getDb } from './db.js';
import { cacheDel, cacheGet, cacheSet } from './redis.js';

const PRODUCT_VERSION_KEY = 'v4:cache:products:version';

export async function getProductsCacheVersion(): Promise<string> {
  const ver = await cacheGet(PRODUCT_VERSION_KEY);
  return ver || '4';
}

export async function invalidateProductCaches(productIds: string[] = []): Promise<void> {
  const keysToDelete = ['v4:cache:products:featured'];
  const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));

  if (uniqueIds.length > 0) {
    for (const pid of uniqueIds) {
      keysToDelete.push(`v4:cache:product:${pid}`);
    }
    try {
      const placeholders = uniqueIds.map(() => '?').join(',');
      const rows = getDb()
        .prepare(`SELECT slug FROM products WHERE id IN (${placeholders})`)
        .all(...uniqueIds) as Array<{ slug: string }>;
      for (const r of rows) {
        if (r.slug) keysToDelete.push(`v4:cache:product:${r.slug}`);
      }
    } catch {
      // Non-fatal
    }
  }

  await Promise.allSettled([
    cacheDel(keysToDelete),
    cacheSet(PRODUCT_VERSION_KEY, String(Date.now()), 86400),
  ]);
}
