import type { OrderStatus } from '../types';

export const TURNSTILE_SITE_KEY = '0x4AAAAAAG93GaVkPaXPVv4U';
export const ASSET_VERSION = '20261223v2';

export function assetUrl(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('/images/')) {
    return `${path}${path.includes('?') ? '&' : '?'}v=${ASSET_VERSION}`;
  }
  return path;
}

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  PENDING: { label: 'Chờ xác nhận', badgeClass: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Đã xác nhận', badgeClass: 'bg-blue-100 text-blue-800' },
  SHIPPING: { label: 'Đang giao hàng', badgeClass: 'bg-purple-100 text-purple-800' },
  COMPLETED: { label: 'Hoàn thành', badgeClass: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Đã hủy', badgeClass: 'bg-red-100 text-red-700' },
};

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; headers: Headers }> {
  const token = localStorage.getItem('auth_token');
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { error?: string }).error || `Lỗi ${res.status}`);
  }
  return { data: json as T, headers: res.headers };
}
