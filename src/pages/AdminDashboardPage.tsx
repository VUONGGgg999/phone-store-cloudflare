import { useEffect, useState } from 'react';
import { BarChart3, AlertTriangle, Package, ShoppingBag, Plus } from 'lucide-react';
import { apiFetch, formatVND } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Category, Order, OrderStatus, Product } from '../types';

interface StatsData {
  totalRevenue: number;
  validOrders: number;
  ordersByStatus: Array<{ status: string; count: number }>;
  topProducts: Array<{ product_name: string; total_sold: number; revenue: number }>;
  lowStockVariants: Array<{
    id: string;
    sku: string;
    color: string;
    ram: string;
    storage: string;
    stock: number;
    product_name: string;
  }>;
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'stats' | 'products' | 'orders'>('stats');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  // Quick Add Product form
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('cat-apple');
  const [newPrice, setNewPrice] = useState('24990000');
  const [newStock, setNewStock] = useState('10');

  const loadAll = async () => {
    const [stRes, prRes, orRes, catRes] = await Promise.all([
      apiFetch<StatsData>('/api/admin/stats'),
      apiFetch<{ products: Product[] }>('/api/admin/products'),
      apiFetch<{ orders: Order[] }>(
        `/api/admin/orders${statusFilter ? `?status=${statusFilter}` : ''}`
      ),
      apiFetch<{ categories: Category[] }>('/api/products/categories'),
    ]);
    setStats(stRes.data);
    setProducts(prRes.data.products);
    setOrders(orRes.data.orders);
    setCategories(catRes.data.categories);
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, statusFilter]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-red-600 font-semibold">
        Bạn không có quyền truy cập trang Quản trị.
      </div>
    );
  }

  const handleUpdateStock = async (variantId: string, stock: number) => {
    await apiFetch(`/api/admin/variants/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    });
    loadAll();
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    await apiFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = `${newName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    await apiFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        categoryId: newCat,
        name: newName,
        slug,
        description: 'Sản phẩm mới chính hãng bảo hành 12 tháng.',
        specs: { 'Màn hình': '6.7 inch OLED 120Hz', Chip: 'Flagship Processor' },
        imageUrl: '/images/iphone-16-pro.svg',
        isFeatured: true,
        variants: [
          {
            sku: `SKU-${Date.now().toString().slice(-6)}`,
            color: 'Đen Titan',
            colorHex: '#1e293b',
            ram: '12GB',
            storage: '256GB',
            price: Number(newPrice),
            stock: Number(newStock),
          },
        ],
      }),
    });
    setNewName('');
    setShowAdd(false);
    loadAll();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Bảng điều khiển Quản trị</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('stats')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'stats' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Thống kê
          </button>
          <button
            onClick={() => setTab('products')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'products' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Sản phẩm & Kho
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'orders' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Đơn hàng ({orders.length})
          </button>
        </div>
      </div>

      {tab === 'stats' && stats && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                TỔNG DOANH THU HỢP LỆ
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatVND(stats.totalRevenue)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ShoppingBag className="h-4 w-4 text-emerald-600" />
                ĐƠN HÀNG HỢP LỆ
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{stats.validOrders}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                SẮP HẾT HÀNG (≤ 5)
              </div>
              <div className="mt-2 text-2xl font-extrabold text-amber-600">
                {stats.lowStockVariants.length} phiên bản
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-slate-900">Top sản phẩm bán chạy</h2>
              <div className="divide-y divide-slate-100 text-sm">
                {stats.topProducts.map((tp, i) => (
                  <div key={i} className="flex justify-between py-2.5">
                    <span className="font-medium text-slate-800">{tp.product_name}</span>
                    <span className="text-slate-600">
                      Đã bán <b>{tp.total_sold}</b> • {formatVND(tp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-slate-900">Cảnh báo tồn kho thấp</h2>
              <div className="divide-y divide-slate-100 text-sm">
                {stats.lowStockVariants.map((v) => (
                  <div key={v.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-slate-800">{v.product_name}</div>
                      <div className="text-xs text-slate-500">
                        {v.sku} • {v.color} ({v.ram}/{v.storage})
                      </div>
                    </div>
                    <span className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                      Còn {v.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Thêm sản phẩm mới
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleCreateProduct}
              className="grid gap-4 rounded-2xl border border-blue-200 bg-blue-50/40 p-5 sm:grid-cols-4"
            >
              <input
                required
                placeholder="Tên điện thoại"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                placeholder="Giá (VND)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  required
                  type="number"
                  placeholder="Tồn kho"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  Lưu
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {products.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900">
                    {p.name} <span className="text-xs font-normal text-slate-500">({p.category_name})</span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {p.variants.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {v.color} • {v.ram}/{v.storage}
                        </div>
                        <div className="text-red-600 font-bold">{formatVND(v.price)}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span>Kho:</span>
                        <input
                          type="number"
                          min={0}
                          defaultValue={v.stock}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== v.stock && val >= 0) handleUpdateStock(v.id, val);
                          }}
                          className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-semibold"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-slate-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="SHIPPING">SHIPPING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{o.id}</span>
                    <span className="ml-2 text-xs text-slate-500">{o.user_email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-red-600">{formatVND(o.total_amount)}</span>
                    <select
                      value={o.status}
                      disabled={o.status === 'CANCELLED'}
                      onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="SHIPPING">SHIPPING</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {o.shipping_name} • {o.shipping_phone} • {o.shipping_address}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
