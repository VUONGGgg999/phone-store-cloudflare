import { sign, verify } from 'hono/jwt';
import type { AppConfig } from './env.js';
import type { AuthUser } from './types.js';

const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Hash a password using Web Crypto API PBKDF2-SHA256 (100,000 iterations + 16-byte random salt).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(derivedBits))}`;
}

/**
 * Verify a password against a stored PBKDF2-SHA256 hash in constant time.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }
  const iterations = parseInt(parts[1], 10);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const actual = new Uint8Array(derivedBits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual[i] ^ expected[i];
  }
  return diff === 0;
}

export async function createJwt(user: AuthUser, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return sign(
    {
      sub: user.sub,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      iat: now,
      exp: now + 60 * 60 * 24 * 7,
    },
    secret,
    'HS256'
  );
}

export async function verifyJwt(token: string, secret: string): Promise<AuthUser | null> {
  try {
    const payload = await verify(token, secret, 'HS256');
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      role: payload.role === 'admin' ? 'admin' : 'customer',
      full_name: String(payload.full_name),
    };
  } catch {
    return null;
  }
}

/**
 * Verify Cloudflare Turnstile token server-side, or allow k6 loadtest bypass key when configured.
 */
export async function verifyTurnstile(
  token: string | undefined,
  remoteIp: string | null,
  config: AppConfig,
  loadtestHeader?: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (
    config.k6LoadtestBypassKey &&
    loadtestHeader &&
    loadtestHeader === config.k6LoadtestBypassKey
  ) {
    return { ok: true };
  }

  if (!token) {
    return { ok: false, error: 'Vui lòng hoàn thành xác thực Turnstile.' };
  }

  const formData = new URLSearchParams();
  formData.append('secret', config.turnstileSecretKey);
  formData.append('response', token);
  if (remoteIp) {
    formData.append('remoteip', remoteIp);
  }

  const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: formData,
  });

  if (!resp.ok) {
    return { ok: false, error: 'Không thể kết nối máy chủ xác thực Turnstile.' };
  }

  const data = (await resp.json()) as { success: boolean; 'error-codes'?: string[] };
  if (!data.success) {
    return { ok: false, error: 'Xác thực Turnstile thất bại. Vui lòng thử lại.' };
  }
  return { ok: true };
}
