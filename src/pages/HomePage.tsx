import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  Zap,
  Truck,
  RotateCcw,
  Award,
  Star,
  Flame,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiFetch, assetUrl, formatVND } from '../lib/api';
import type { Category, Product } from '../types';

const PAGE_SIZE = 12;

const PRICE_CHIPS = [
  { key: '', label: 'Tất cả giá' },
  { key: 'under7', label: 'Dưới 7 triệu' },
  { key: '7to15', label: '7 - 15 triệu' },
  { key: '15to25', label: '15 - 25 triệu' },
  { key: 'over25', label: 'Trên 25 triệu' },
];

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cacheHeader, setCacheHeader] = useState<string>('');
  const [page, setPage] = useState(1);

  // Flash sale countdown (2h 45m rolling)
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 45 * 60 + 30);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const brand = searchParams.get('brand') || '';
  const ram = searchParams.get('ram') || '';
  const storage = searchParams.get('storage') || '';
  const priceRange = searchParams.get('price') || '';
  const sort = searchParams.get('sort') || 'featured';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 2 * 3600 + 45 * 60));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setQ(searchParams.get('q') || '');
  }, [searchParams.get('q')]);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/api/products/categories').then(({ data }) =>
      setCategories(data.categories)
    );
    apiFetch<{ products: Product[] }>('/api/products/featured').then(({ data }) =>
      setFeatured(data.products)
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    setPage(1);
    const params = new URLSearchParams();
    const qParam = searchParams.get('q') || '';
    if (qParam.trim()) params.set('q', qParam.trim());
    if (brand) params.set('brand', brand);
    if (ram) params.set('ram', ram);
    if (storage) params.set('storage', storage);
    if (sort) params.set('sort', sort);

    if (priceRange === 'under7') {
      params.set('maxPrice', '7000000');
    } else if (priceRange === '7to15') {
      params.set('minPrice', '7000000');
      params.set('maxPrice', '15000000');
    } else if (priceRange === '15to25') {
      params.set('minPrice', '15000000');
      params.set('maxPrice', '25000000');
    } else if (priceRange === 'over25') {
      params.set('minPrice', '25000000');
    }

    apiFetch<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then(({ data, headers }) => {
        setProducts(data.products);
        setCacheHeader(headers.get('X-Cache') || '');
      })
      .finally(() => setLoading(false));
  }, [brand, ram, storage, priceRange, sort, searchParams.get('q')]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('q', q.trim());
  };

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const paginatedProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-8 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-bold text-blue-300 ring-1 ring-blue-400/30">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                LỄ HỘI FLAGSHIP 2026 • TRẢ GÓP 0%
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
                Smartphone Chính Hãng <br />
                <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  Giá Tốt Nhất Thị Trường
                </span>
              </h1>
              <p className="max-w-xl text-sm sm:text-base text-slate-300">
                Đầy đủ 25+ siêu phẩm Apple, Samsung, Xiaomi, OPPO, Vivo, Realme mới nhất. Tồn kho cập nhật nguyên tử theo thời gian thực trên Cloudflare Edge.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#catalog"
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 transition"
                >
                  Khám phá ngay
                </a>
                <Link
                  to="/?brand=apple"
                  className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20 transition"
                >
                  Xem iPhone 16 Series
                </Link>
              </div>
            </div>

            <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-4">
              {featured.slice(0, 2).map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.id}`}
                  className="group rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 hover:bg-white/15 transition"
                >
                  <img
                    src={assetUrl(p.image_url)}
                    alt={p.name}
                    className="mx-auto h-36 w-32 object-contain transition-transform group-hover:scale-105"
                  />
                  <div className="mt-3 text-sm font-bold text-white truncate">{p.name}</div>
                  <div className="text-sm font-extrabold text-amber-300">{formatVND(p.min_price)}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Service Guarantee Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Chính hãng VN/A</div>
              <div className="text-[11px] text-slate-500">Nguyên seal, VAT đầy đủ</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Bảo hành 12 tháng</div>
              <div className="text-[11px] text-slate-500">Tại TTBH ủy quyền</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">1 đổi 1 trong 30 ngày</div>
              <div className="text-[11px] text-slate-500">Nếu có lỗi nhà sản xuất</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Giao nhanh 2 giờ</div>
              <div className="text-[11px] text-slate-500">Miễn phí toàn quốc</div>
            </div>
          </div>
        </div>
      </section>

      {/* Flash Sale Section */}
      {featured.length > 0 && !brand && !searchParams.get('q') && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-orange-500 p-5 sm:p-6 shadow-md">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-2.5">
                <Flame className="h-6 w-6 text-yellow-300 fill-yellow-300" />
                <h2 className="text-xl font-extrabold tracking-tight uppercase">
                  Giảm giá sốc • Ưu đãi nổi bật
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="uppercase opacity-90">Kết thúc sau:</span>
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm text-white">
                  {hh}
                </span>
                <span>:</span>
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm text-white">
                  {mm}
                </span>
                <span>:</span>
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm text-white">
                  {ss}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {featured.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Bar + Full Catalog */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md md:hidden">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm kiếm điện thoại..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-20 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
              >
                Tìm
              </button>
            </form>

            {/* Brand pills (6 brands) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => updateFilter('brand', '')}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  !brand
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả hãng
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateFilter('brand', cat.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    brand === cat.slug
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {cacheHeader && (
              <span className="self-start lg:self-auto rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                Bộ nhớ đệm biên: {cacheHeader === 'HIT' ? 'Trúng (HIT)' : 'Mới (MISS)'} • {products.length} sản phẩm
              </span>
            )}
          </div>

          {/* Quick Price Chips + RAM/Storage/Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRICE_CHIPS.map((chip) => (
                <button
                  key={chip.key}
                  onClick={() => updateFilter('price', chip.key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    priceRange === chip.key
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-400 hidden sm:block" />
              <select
                value={ram}
                onChange={(e) => updateFilter('ram', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Tất cả RAM</option>
                <option value="4GB">4GB</option>
                <option value="6GB">6GB</option>
                <option value="8GB">8GB</option>
                <option value="12GB">12GB</option>
                <option value="16GB">16GB</option>
              </select>

              <select
                value={storage}
                onChange={(e) => updateFilter('storage', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Bộ nhớ trong</option>
                <option value="128GB">128GB</option>
                <option value="256GB">256GB</option>
                <option value="512GB">512GB</option>
                <option value="1TB">1TB</option>
              </select>

              <select
                value={sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="featured">Sắp xếp: Nổi bật</option>
                <option value="bestseller">Bán chạy nhất</option>
                <option value="price_asc">Giá: Thấp đến Cao</option>
                <option value="price_desc">Giá: Cao đến Thấp</option>
                <option value="newest">Mới nhất</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Sparkles className="h-5 w-5 text-blue-600" />
              Danh sách điện thoại ({products.length})
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-96 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-slate-500">Không tìm thấy sản phẩm phù hợp với bộ lọc.</p>
              <button
                onClick={() => {
                  setQ('');
                  setSearchParams({});
                }}
                className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Xóa toàn bộ bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {paginatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Trước
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        onClick={() => setPage(pNum)}
                        className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                          page === pNum
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Sau
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const firstVariant = product.variants[0];
  const discount =
    firstVariant?.original_price && firstVariant.original_price > firstVariant.price
      ? Math.round(
          ((firstVariant.original_price - firstVariant.price) / firstVariant.original_price) * 100
        )
      : 0;

  const screenSpec = product.specs['Màn hình']?.split(' ').slice(0, 2).join(' ') || '';
  const ramRom = firstVariant ? `${firstVariant.ram}/${firstVariant.storage}` : '';

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
    >
      <div className="relative mb-3 flex h-44 sm:h-48 items-center justify-center rounded-xl bg-white p-2 overflow-hidden">
        {discount > 0 && (
          <span className="absolute left-2 top-2 z-10 rounded-lg bg-red-600 px-2 py-0.5 text-[11px] font-extrabold text-white shadow-xs">
            -{discount}%
          </span>
        )}
        {product.badge && (
          <span className="absolute right-2 top-2 z-10 rounded-lg bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-blue-200">
            {product.badge}
          </span>
        )}
        <img
          src={assetUrl(product.image_url)}
          alt={product.name}
          className="h-38 sm:h-40 w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {product.category_name}
      </div>
      <h3 className="mt-0.5 font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600">
        {product.name}
      </h3>

      {/* Quick Spec Pills */}
      <div className="mt-2 flex flex-wrap gap-1">
        {screenSpec && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
            {screenSpec}
          </span>
        )}
        {ramRom && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
            {ramRom}
          </span>
        )}
      </div>

      {/* Price */}
      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <span className="text-base font-extrabold text-red-600">
          {formatVND(product.min_price)}
        </span>
        {firstVariant?.original_price && firstVariant.original_price > product.min_price && (
          <span className="text-xs text-slate-400 line-through">
            {formatVND(firstVariant.original_price)}
          </span>
        )}
      </div>

      {/* Rating & Sold */}
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
        <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
        <span className="font-semibold text-slate-700">{(product.rating ?? 4.8).toFixed(1)}</span>
        <span>•</span>
        <span>Đã bán {product.sold_count ?? 0}</span>
      </div>

      {/* Colors & Stock */}
      <div className="mt-auto pt-3 flex items-center justify-between text-xs border-t border-slate-100">
        <div className="flex items-center gap-1">
          {product.variants.slice(0, 4).map((v) => (
            <span
              key={v.id}
              className="h-3 w-3 rounded-full border border-slate-300"
              style={{ backgroundColor: v.color_hex }}
              title={v.color}
            />
          ))}
        </div>
        <span
          className={
            product.total_stock > 0
              ? 'text-emerald-600 font-semibold text-[11px]'
              : 'text-red-500 font-semibold text-[11px]'
          }
        >
          {product.total_stock > 0 ? `Còn ${product.total_stock}` : 'Hết hàng'}
        </span>
      </div>
    </Link>
  );
}
