import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, assetUrl, formatVND } from '../lib/api';
import { TurnstileWidget } from '../components/TurnstileWidget';
import type { Order } from '../types';

export function CartCheckoutPage() {
  const { items, totalAmount, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingName, setShippingName] = useState(user?.full_name || '');
  const [shippingPhone, setShippingPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [note, setNote] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      if (!shippingName) setShippingName(user.full_name);
      if (!shippingPhone && user.phone) setShippingPhone(user.phone);
      if (!shippingAddress && user.address) setShippingAddress(user.address);
    }
  }, [user]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const { data } = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          shippingName,
          shippingPhone,
          shippingAddress,
          note,
          turnstileToken,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      setCreatedOrder(data.order);
      clearCart();
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt hàng thất bại.');
      setResetSignal((s) => s + 1);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Đặt hàng thành công!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Mã đơn hàng: <span className="font-mono font-bold text-blue-600">{createdOrder.id}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Mã chống trùng đơn: <span className="font-mono">{createdOrder.idempotency_key}</span>
          </p>
          <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Người nhận:</span>
              <span className="font-semibold">{createdOrder.shipping_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng thanh toán:</span>
              <span className="font-bold text-red-600">{formatVND(createdOrder.total_amount)}</span>
            </div>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/orders"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Theo dõi đơn hàng
            </Link>
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-14 w-14 text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-800">Giỏ hàng của bạn đang trống</h2>
        <p className="mt-2 text-sm text-slate-500">Hãy chọn cho mình chiếc điện thoại ưng ý nhé!</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Khám phá sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-slate-900">Giỏ hàng & Thanh toán</h1>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="lg:col-span-7 space-y-4">
          {items.map((item) => (
            <div
              key={item.variantId}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <img
                src={assetUrl(item.imageUrl)}
                alt={item.productName}
                className="h-20 w-20 rounded-xl bg-slate-50 object-contain p-1"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${item.productId}`}
                  className="font-bold text-slate-900 hover:text-blue-600 truncate block"
                >
                  {item.productName}
                </Link>
                <div className="text-xs text-slate-500">
                  {item.color} • {item.ram}/{item.storage}
                </div>
                <div className="mt-1 text-sm font-bold text-red-600">{formatVND(item.price)}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                  className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                  className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                onClick={() => removeItem(item.variantId)}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Checkout Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCheckout}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">Thông tin giao hàng</h2>

            {!user && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Vui lòng{' '}
                  <Link to="/login" className="font-bold underline">
                    đăng nhập
                  </Link>{' '}
                  để hoàn tất đặt hàng.
                </span>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-600">{error}</div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Họ và tên</label>
              <input
                required
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="Nguyễn Văn A"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Số điện thoại</label>
              <input
                required
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="0901234567"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Địa chỉ nhận hàng</label>
              <textarea
                required
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Ghi chú (tùy chọn)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="Giao giờ hành chính..."
              />
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
              Mã chống trùng đơn:{' '}
              <span className="font-mono text-slate-700">{idempotencyKey.slice(0, 18)}...</span>
            </div>

            <TurnstileWidget onVerify={setTurnstileToken} resetSignal={resetSignal} />

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-base font-bold">
                <span>Tổng cộng:</span>
                <span className="text-xl text-red-600">{formatVND(totalAmount)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting || !user}
                className="mt-4 w-full rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition"
              >
                {submitting ? 'Đang xử lý đơn hàng...' : 'Xác nhận đặt hàng'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
