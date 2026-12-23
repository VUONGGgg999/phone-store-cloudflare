import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Smartphone,
  Tags,
  Package,
  Store,
  LogOut,
  BarChart3,
  AlertTriangle,
  ShoppingBag,
  Layers,
  Plus,
  Search,
  Pencil,
  X,
} from 'lucide-react';
import { apiFetch, assetUrl, formatVND, ORDER_STATUS_META } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Category, Order, OrderStatus, Product } from '../types';

interface StatsData {
  totalRevenue: number;
  validOrders: number;
  totalProducts: number;
  totalVariants: number;
  ordersByStatus: Array<{ status: string; count: number }>;
  topProducts: Array<{ product_name: string; total_sold: number; revenue: number }>;
  brandRevenue: Array<{ brand_name: string; revenue: number; units_sold: number }>;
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<'stats' | 'products' | 'categories' | 'orders'>('stats');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Filters
  const [productQuery, setProductQuery] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Add Product Form
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('cat-apple');
  const [newPrice, setNewPrice] = useState('24990000');
  const [newStock, setNewStock] = useState('15');
  const [newDesc, setNewDesc] = useState('');

  // Add Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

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

    const editId = searchParams.get('edit');
    if (editId) {
      setTab('products');
      const found = prRes.data.products.find((p) => p.id === editId);
      if (found) setEditingProduct(found);
      setSearchParams({});
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, statusFilter]);

  const handleUpdateVariant = async (
    variantId: string,
    price: number,
    originalPrice: number | null,
    stock: number,
    imageUrl: string
  ) => {
    await apiFetch(`/api/admin/variants/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ price, originalPrice, stock, imageUrl }),
    });
    await loadAll();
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
        description: newDesc || 'Sản phẩm chính hãng bảo hành 12 tháng.',
        specs: { 'Màn hình': '6.7 inch OLED 120Hz', Chipset: 'Flagship Processor' },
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
            originalPrice: Math.round(Number(newPrice) * 1.1),
            stock: Number(newStock),
          },
        ],
      }),
    });
    setNewName('');
    setNewDesc('');
    setShowAddModal(false);
    loadAll();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await apiFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: catName, slug, description: catDesc }),
    });
    setCatName('');
    setCatDesc('');
    loadAll();
  };

  const filteredProducts = products.filter(
    (p) =>
      !productQuery.trim() ||
      p.name.toLowerCase().includes(productQuery.toLowerCase()) ||
      p.category_name.toLowerCase().includes(productQuery.toLowerCase())
  );

  const filteredOrders = orders.filter(
    (o) =>
      !orderQuery.trim() ||
      o.id.toLowerCase().includes(orderQuery.toLowerCase()) ||
      (o.user_email || '').toLowerCase().includes(orderQuery.toLowerCase()) ||
      o.shipping_name.toLowerCase().includes(orderQuery.toLowerCase())
  );

  const maxBrandRev = Math.max(1, ...(stats?.brandRevenue.map((b) => b.revenue) || [1]));
  const maxTopRev = Math.max(1, ...(stats?.topProducts.map((t) => t.revenue) || [1]));

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-extrabold">
            A
          </div>
          <div>
            <div className="text-sm font-bold text-white">Quản trị VuongMobile</div>
            <div className="text-[11px] text-slate-400 truncate max-w-40">{user?.email}</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 text-sm">
          <button
            onClick={() => setTab('stats')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium transition ${
              tab === 'stats' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Tổng quan
          </button>
          <button
            onClick={() => setTab('products')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium transition ${
              tab === 'products' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Sản phẩm & Tồn kho
          </button>
          <button
            onClick={() => setTab('categories')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium transition ${
              tab === 'categories' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            <Tags className="h-4 w-4" />
            Quản lý danh mục
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium transition ${
              tab === 'orders' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            <Package className="h-4 w-4" />
            Quản lý đơn hàng ({orders.length})
          </button>
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-1.5 text-sm">
          <Link
            to="/"
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium text-emerald-400 hover:bg-slate-800 transition"
          >
            <Store className="h-4 w-4" />
            Xem giao diện cửa hàng
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium text-red-400 hover:bg-slate-800 transition"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-6">
        {tab === 'stats' && stats && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">Tổng quan hệ thống</h1>

            {/* 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>TỔNG DOANH THU</span>
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {formatVND(stats.totalRevenue)}
                </div>
                <div className="mt-1 text-xs text-emerald-600 font-medium">Không tính đơn đã hủy</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>ĐƠN HÀNG HỢP LỆ</span>
                  <ShoppingBag className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{stats.validOrders}</div>
                <div className="mt-1 text-xs text-slate-500">Đơn đang xử lý & hoàn thành</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>SẢN PHẨM / PHIÊN BẢN</span>
                  <Layers className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {stats.totalProducts} / {stats.totalVariants}
                </div>
                <div className="mt-1 text-xs text-slate-500">Đang kinh doanh trên hệ thống</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>SẮP HẾT HÀNG (≤ 5)</span>
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-amber-600">
                  {stats.lowStockVariants.length}
                </div>
                <div className="mt-1 text-xs text-slate-500">Phiên bản cần nhập thêm</div>
              </div>
            </div>

            {/* 2 Visual Bar Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="mb-4 font-bold text-slate-900">Doanh thu theo Hãng</h2>
                <div className="space-y-3">
                  {stats.brandRevenue.map((b) => {
                    const pct = Math.round((b.revenue / maxBrandRev) * 100);
                    return (
                      <div key={b.brand_name} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">{b.brand_name}</span>
                          <span className="text-slate-900">
                            {formatVND(b.revenue)} ({b.units_sold} máy)
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="mb-4 font-bold text-slate-900">Top sản phẩm bán chạy</h2>
                <div className="space-y-3">
                  {stats.topProducts.map((tp, i) => {
                    const pct = Math.round((tp.revenue / maxTopRev) * 100);
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700 truncate max-w-52">{tp.product_name}</span>
                          <span className="text-slate-900">
                            {tp.total_sold} máy • {formatVND(tp.revenue)}
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Low Stock Alert Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-3 font-bold text-slate-900">Cảnh báo tồn kho thấp</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {stats.lowStockVariants.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-800">{v.product_name}</div>
                      <div className="text-slate-500">
                        {v.sku} • {v.color} ({v.ram}/{v.storage})
                      </div>
                    </div>
                    <span className="rounded-lg bg-red-100 px-2.5 py-1 font-bold text-red-700">
                      Còn {v.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-slate-900">
                Quản lý sản phẩm & Tồn kho ({filteredProducts.length})
              </h1>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Tìm sản phẩm hoặc hãng..."
                    className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  Thêm sản phẩm
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Hãng</th>
                    <th className="px-4 py-3">Phiên bản</th>
                    <th className="px-4 py-3">Tổng tồn kho</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 flex items-center gap-3">
                          <img src={assetUrl(p.image_url)} alt={p.name} className="h-10 w-10 object-contain" />
                          <span className="font-bold text-slate-900">{p.name}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{p.category_name}</td>
                        <td className="px-4 py-3 text-slate-600">{p.variants.length} phiên bản</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                              totalStock <= 5
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {totalStock} máy
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setEditingProduct(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Sửa giá & kho
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-slate-900">Quản lý danh mục (Hãng)</h1>
            <form
              onSubmit={handleCreateCategory}
              className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Tên hãng (VD: Sony)"
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Mô tả ngắn"
                className="flex-1 min-w-48 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Thêm hãng
              </button>
            </form>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="font-bold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-400">Mã định danh: {c.slug}</div>
                  <div className="mt-1 text-xs text-slate-600">{c.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-slate-900">Quản lý đơn hàng</h1>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Tìm mã đơn, email..."
                    className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                {(['', 'PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'] as const).map((st) => (
                  <button
                    key={st || 'ALL'}
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {st ? ORDER_STATUS_META[st].label : 'Tất cả'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredOrders.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-900">{o.id}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ORDER_STATUS_META[o.status].badgeClass
                        }`}
                      >
                        {ORDER_STATUS_META[o.status].label}
                      </span>
                      <span className="text-xs text-slate-500">{o.user_email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-red-600">{formatVND(o.total_amount)}</span>
                      <select
                        value={o.status}
                        disabled={o.status === 'CANCELLED'}
                        onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="PENDING">Chờ xác nhận</option>
                        <option value="CONFIRMED">Đã xác nhận</option>
                        <option value="SHIPPING">Đang giao hàng</option>
                        <option value="COMPLETED">Hoàn thành</option>
                        <option value="CANCELLED">Đã hủy</option>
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
      </main>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateProduct}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Thêm sản phẩm mới</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <input
              required
              placeholder="Tên điện thoại"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                placeholder="Giá bán (VND)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <input
                required
                type="number"
                placeholder="Tồn kho"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Mô tả sản phẩm..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Lưu sản phẩm
            </button>
          </form>
        </div>
      )}

      {/* Edit Product Variants Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingProduct.name}</h3>
                <p className="text-xs text-slate-500">Chỉnh sửa giá bán và tồn kho từng phiên bản</p>
              </div>
              <button onClick={() => setEditingProduct(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3">
              {editingProduct.variants.map((v) => (
                <VariantEditRow key={v.id} variant={v} onSave={handleUpdateVariant} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VariantEditRow({
  variant,
  onSave,
}: {
  variant: Product['variants'][number];
  onSave: (
    id: string,
    price: number,
    originalPrice: number | null,
    stock: number,
    imageUrl: string
  ) => Promise<void>;
}) {
  const [price, setPrice] = useState(String(variant.price));
  const [originalPrice, setOriginalPrice] = useState(
    variant.original_price ? String(variant.original_price) : ''
  );
  const [stock, setStock] = useState(String(variant.stock));
  const [imageUrl, setImageUrl] = useState(variant.image_url || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await onSave(
      variant.id,
      Number(price),
      originalPrice ? Number(originalPrice) : null,
      Number(stock),
      imageUrl
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-44">
          <span
            className="h-4 w-4 rounded-full border border-slate-300"
            style={{ backgroundColor: variant.color_hex }}
          />
          <div>
            <div className="font-bold text-slate-900">
              {variant.color} • {variant.ram}/{variant.storage}
            </div>
            <div className="font-mono text-slate-400">Mã: {variant.sku}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-slate-500">Giá bán:</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
          />
          <label className="text-slate-500">Giá gốc:</label>
          <input
            type="number"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
          />
          <label className="text-slate-500">Kho:</label>
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-semibold"
          />
          <button
            onClick={handleSave}
            className="rounded-lg bg-blue-600 px-3 py-1.5 font-bold text-white hover:bg-blue-700"
          >
            {saved ? 'Đã lưu!' : 'Cập nhật'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-slate-500 shrink-0">Đường dẫn ảnh:</label>
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="/images/phones/variants/..."
          className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px]"
        />
      </div>
    </div>
  );
}
