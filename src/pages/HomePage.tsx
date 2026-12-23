import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, ShieldCheck, Zap, Truck } from 'lucide-react';
import { apiFetch, formatVND } from '../lib/api';
import type { Category, Product } from '../types';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cacheHeader, setCacheHeader] = useState<string>('');

  const [q, setQ] = useState(searchParams.get('q') || '');
  const brand = searchParams.get('brand') || '';
  const ram = searchParams.get('ram') || '';
  const storage = searchParams.get('storage') || '';
  const priceRange = searchParams.get('price') || '';
  const sort = searchParams.get('sort') || 'newest';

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
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (brand) params.set('brand', brand);
    if (ram) params.set('ram', ram);
    if (storage) params.set('storage', storage);
    if (sort) params.set('sort', sort);
    if (priceRange === 'under15') {
      params.set('maxPrice', '15000000');
    } else if (priceRange === '15to25') {
      params.set('minPrice', '15000000');
      params.set('maxPrice', '25000000');
    } else if (priceRange === '25to35') {
      params.set('minPrice', '25000000');
      params.set('maxPrice', '35000000');
    } else if (priceRange === 'over35') {
      params.set('minPrice', '35000000');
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

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300 ring-1 ring-blue-400/30">
                <Zap className="h-3.5 w-3.5" />
                Cloudflare Edge Serverless • Giao nhanh 2H
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                Flagship Chính Hãng <br />
                <span className="text-blue-400">Giá Tốt Nhất 2026</span>
              </h1>
              <p className="max-w-xl text-base text-slate-300">
                Trải nghiệm mua sắm điện thoại Apple, Samsung, Xiaomi, OPPO thế hệ mới. Bảo hành 12 tháng chính hãng, cam kết tồn kho thời gian thực.
              </p>
              <div className="flex flex-wrap gap-6 pt-2 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  100% Chính hãng VN/A
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-blue-400" />
                  Freeship toàn quốc
                </div>
              </div>
            </div>
            <div className="hidden lg:flex justify-end gap-4">
              {featured.slice(0, 2).map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.id}`}
                  className="group w-52 rounded-2xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15 hover:bg-white/15 transition"
                >
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="mx-auto h-40 w-36 object-contain transition-transform group-hover:scale-105"
                  />
                  <div className="mt-3 text-sm font-semibold text-white truncate">{p.name}</div>
                  <div className="text-sm font-bold text-amber-300">{formatVND(p.min_price)}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Section */}
      {featured.length > 0 && !brand && !searchParams.get('q') && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <Sparkles className="h-5 w-5 text-amber-500" />
              Sản phẩm nổi bật
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featured.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm iPhone 16, Galaxy S25, Xiaomi..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-24 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Tìm kiếm
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-400 hidden sm:block" />
              <select
                value={priceRange}
                onChange={(e) => updateFilter('price', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Tất cả mức giá</option>
                <option value="under15">Dưới 15 triệu</option>
                <option value="15to25">15 - 25 triệu</option>
                <option value="25to35">25 - 35 triệu</option>
                <option value="over35">Trên 35 triệu</option>
              </select>

              <select
                value={ram}
                onChange={(e) => updateFilter('ram', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Tất cả RAM</option>
                <option value="6GB">6GB</option>
                <option value="8GB">8GB</option>
                <option value="12GB">12GB</option>
                <option value="16GB">16GB</option>
              </select>

              <select
                value={storage}
                onChange={(e) => updateFilter('storage', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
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
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá: Thấp đến Cao</option>
                <option value="price_desc">Giá: Cao đến Thấp</option>
              </select>
            </div>
          </div>

          {/* Brand pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <button
              onClick={() => updateFilter('brand', '')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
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
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  brand === cat.slug
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
            {cacheHeader && (
              <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-500">
                KV Edge Cache: {cacheHeader}
              </span>
            )}
          </div>
        </div>

        {/* Product Grid */}
        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-slate-500">Không tìm thấy sản phẩm phù hợp với bộ lọc.</p>
              <button
                onClick={() => {
                  setQ('');
                  setSearchParams({});
                }}
                className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const firstVariant = product.variants[0];
  const discount =
    firstVariant?.original_price && firstVariant.original_price > product.min_price
      ? Math.round(((firstVariant.original_price - product.min_price) / firstVariant.original_price) * 100)
      : 0;

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
    >
      <div className="relative mb-3 flex h-48 items-center justify-center rounded-xl bg-slate-50 p-3">
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-lg bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
            -{discount}%
          </span>
        )}
        <span className="absolute right-2 top-2 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-medium text-slate-600 shadow-xs">
          {product.category_name}
        </span>
        <img
          src={product.image_url}
          alt={product.name}
          className="h-40 w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <h3 className="font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600">
        {product.name}
      </h3>
      <p className="mt-1 text-xs text-slate-500 line-clamp-1">
        {product.specs['Chip'] || ''} • {product.specs['Màn hình']?.split(' ')[0] || ''}
      </p>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-base font-extrabold text-red-600">
          {formatVND(product.min_price)}
        </span>
        {firstVariant?.original_price && (
          <span className="text-xs text-slate-400 line-through">
            {formatVND(firstVariant.original_price)}
          </span>
        )}
      </div>

      <div className="mt-auto pt-3 flex items-center justify-between text-xs">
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
        <span className={product.total_stock > 0 ? 'text-emerald-600 font-medium' : 'text-red-500 font-medium'}>
          {product.total_stock > 0 ? `Còn ${product.total_stock} máy` : 'Hết hàng'}
        </span>
      </div>
    </Link>
  );
}
