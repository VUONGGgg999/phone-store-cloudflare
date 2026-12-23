import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, XCircle } from 'lucide-react';
import { apiFetch, formatVND } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Order, OrderStatus } from '../types';

const STATUS_META: Record<OrderStatus, { label: string; color: string }> = {
  PENDING: { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800' },
  SHIPPING: { label: 'Đang giao hàng', color: 'bg-purple-100 text-purple-800' },
  COMPLETED: { label: 'Hoàn thành', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
};

export function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = () => {
    setLoading(true);
    apiFetch<{ orders: Order[] }>('/api/orders')
      .then(({ data }) => setOrders(data.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi tải đơn hàng'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadOrders();
    else setLoading(false);
  }, [user]);

  const handleCancel = async (orderId: string) => {
    if (!confirm('Bạn chắc chắn muốn hủy đơn hàng này? Tồn kho sẽ được hoàn trả.')) return;
    try {
      await apiFetch(`/api/orders/${orderId}/cancel`, { method: 'POST' });
      loadOrders();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể hủy đơn hàng');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-slate-600">Vui lòng đăng nhập để xem lịch sử đơn hàng.</p>
        <Link to="/login" className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Package className="h-6 w-6 text-blue-600" />
        Đơn hàng của tôi
      </h1>

      {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-500">Bạn chưa có đơn hàng nào.</p>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline">
            Mua sắm ngay →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const st = STATUS_META[o.status] || STATUS_META.PENDING;
            return (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-sm font-bold text-slate-900">{o.id}</span>
                    <span className="ml-3 text-xs text-slate-400">{o.created_at}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${st.color}`}>
                      {st.label}
                    </span>
                    {o.status === 'PENDING' && (
                      <button
                        onClick={() => handleCancel(o.id)}
                        className="flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Hủy đơn
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 divide-y divide-slate-100">
                  {o.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between py-2 text-sm">
                      <div>
                        <span className="font-semibold text-slate-800">{it.product_name}</span>
                        <span className="ml-2 text-xs text-slate-500">({it.variant_label})</span>
                        <span className="ml-2 text-xs font-semibold text-slate-600">x{it.quantity}</span>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatVND(it.unit_price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-sm">
                  <div className="text-xs text-slate-500">
                    Giao tới: {o.shipping_name} • {o.shipping_phone} • {o.shipping_address}
                  </div>
                  <div className="font-bold text-red-600 text-base">
                    Tổng: {formatVND(o.total_amount)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
