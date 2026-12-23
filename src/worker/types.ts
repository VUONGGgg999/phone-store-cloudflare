export interface Env {
  DB: D1Database;
  CACHE_KV: KVNamespace;
  ASSETS: Fetcher;
  ENVIRONMENT: string;
  APP_VERSION: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  JWT_SECRET: string;
  K6_LOADTEST_BYPASS_KEY?: string;
}

export interface AuthUser {
  sub: string;
  email: string;
  role: 'customer' | 'admin';
  full_name: string;
}

export type AppVariables = {
  user: AuthUser;
};
