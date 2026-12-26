import fs from 'node:fs';
import path from 'node:path';

let loadedLocalEnv = false;

function loadEnvFileIfNeeded(): void {
  if (loadedLocalEnv) return;
  loadedLocalEnv = true;

  for (const filename of ['.env', '.dev.vars']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

export interface AppConfig {
  port: number;
  databasePath: string;
  migrationsDir: string;
  redisUrl: string;
  environment: string;
  appVersion: string;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
  jwtSecret: string;
  k6LoadtestBypassKey: string;
}

export function getConfig(): AppConfig {
  loadEnvFileIfNeeded();
  return {
    port: Number(process.env.PORT || 3000),
    databasePath: process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'phonestore.db'),
    migrationsDir: process.env.MIGRATIONS_DIR || path.resolve(process.cwd(), 'migrations'),
    redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    environment: process.env.ENVIRONMENT || process.env.NODE_ENV || 'production',
    appVersion: process.env.APP_VERSION || '2.0.0',
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '0x4AAAAAAG93GaVkPaXPVv4U',
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',
    jwtSecret: process.env.JWT_SECRET || '',
    k6LoadtestBypassKey: process.env.K6_LOADTEST_BYPASS_KEY || '',
  };
}
