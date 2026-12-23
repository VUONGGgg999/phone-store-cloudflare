import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ShoppingCart,
  ShieldCheck,
  Cpu,
  Star,
  Pencil,
  Gift,
  Truck,
} from 'lucide-react';
import { apiFetch, assetUrl, formatVND } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ProductCard } from './HomePage';
import type { Product, ProductVariant } from '../types';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedToast, setAddedToast] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<{ product: Product; related?: Product[] }>(`/api/products/${id}`)
      .then(({ data }) => {
        setProduct(data.product);
        setRelated(data.related || []);
        if (data.product.variants.length > 0) {
          const inStock = data.product.variants.find((v) => v.stock > 0);
          setSelectedVariant(inStock || data.product.variants[0]);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">Không tìm thấy sản phẩm</h2>
        <Link to="/" className="mt-4 inline-block text-blue-600 hover:underline">
          ← Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const activeImage = selectedVariant?.image_url || product.image_url;

  const discount =
    selectedVariant?.original_price && selectedVariant.original_price > selectedVariant.price
      ? Math.round(
          ((selectedVariant.original_price - selectedVariant.price) / selectedVariant.original_price) *
            100
        )
      : 0;

  const handleAddToCart = (buyNow = false) => {
    if (isAdmin || !selectedVariant || selectedVariant.stock <= 0) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      imageUrl: activeImage,
      color: selectedVariant.color,
      ram: selectedVariant.ram,
      storage: selectedVariant.storage,
      price: selectedVariant.price,
      quantity: 1,
      maxStock: selectedVariant.stock,
    });
    if (buyNow) {
      navigate('/cart');
    } else {
      setAddedToast(true);
      setTimeout(() => setAddedToast(false), 2000);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      <div>
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Image */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-4">
              <div className="relative rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                {product.badge && (
                  <span className="absolute left-5 top-5 z-10 rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                    {product.badge}
                  </span>
                )}
                {selectedVariant && (
                  <span className="absolute right-5 top-5 z-10 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <span
                      className="h-3 w-3 rounded-full border border-slate-300"
                      style={{ backgroundColor: selectedVariant.color_hex }}
                    />
                    {selectedVariant.color}
                  </span>
                )}
                <img
                  key={activeImage}
                  src={assetUrl(activeImage)}
                  alt={`${product.name}${selectedVariant ? ` - ${selectedVariant.color}` : ''}`}
                  className="mx-auto h-80 w-full object-contain transition-all duration-300 ease-out"
                />
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Cam kết chính hãng 100% — Bảo hành 12 tháng
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-emerald-600" />
                  Giao nhanh 2H miễn phí • Kiểm tra máy trước khi thanh toán
                </div>
              </div>
            </div>
          </div>

          {/* Right Info & Variants */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {product.category_name}
                </span>
                <div className="flex items-center gap-1 text-xs text-slate-600">
                  <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold">{(product.rating ?? 4.8).toFixed(1)}</span>
                  <span>• Đã bán {product.sold_count ?? 0}</span>
                </div>
              </div>
              <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{product.name}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
            </div>

            {selectedVariant && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
                <div>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-red-600">
                      {formatVND(selectedVariant.price)}
                    </span>
                    {selectedVariant.original_price !== null &&
                      selectedVariant.original_price > selectedVariant.price && (
                        <>
                          <span className="text-base text-slate-400 line-through">
                            {formatVND(selectedVariant.original_price)}
                          </span>
                          <span className="rounded-lg bg-red-100 px-2 py-0.5 text-xs font-extrabold text-red-600">
                            -{discount}%
                          </span>
                        </>
                      )}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500">
                    Mã sản phẩm: <span className="font-mono font-semibold text-slate-700">{selectedVariant.sku}</span>{' '}
                    •{' '}
                    <span
                      className={
                        selectedVariant.stock > 0
                          ? 'font-bold text-emerald-600'
                          : 'font-bold text-red-600'
                      }
                    >
                      {selectedVariant.stock > 0
                        ? `Còn ${selectedVariant.stock} sản phẩm`
                        : 'Tạm hết hàng'}
                    </span>
                  </div>
                </div>

                {/* Variant Selector with real color dots */}
                <div>
                  <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Chọn phiên bản (Màu sắc & RAM/ROM)
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {product.variants.map((v) => {
                      const active = selectedVariant.id === v.id;
                      return (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVariant(v)}
                          className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`h-6 w-6 rounded-full border-2 shrink-0 ${
                                active ? 'border-blue-600' : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: v.color_hex }}
                            />
                            <div>
                              <div className="text-sm font-bold text-slate-900">
                                {v.ram} / {v.storage}
                              </div>
                              <div className="text-xs text-slate-500">{v.color}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-extrabold text-red-600">
                              {formatVND(v.price)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {v.stock > 0 ? `Còn ${v.stock}` : 'Hết'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Promo box */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Gift className="h-4 w-4 text-amber-600" />
                    Ưu đãi kèm theo:
                  </div>
                  <p>• Hỗ trợ trả góp 0% lãi suất qua thẻ tín dụng.</p>
                  <p>• Tặng ốp lưng chính hãng & dán cường lực cao cấp.</p>
                </div>

                {/* Action Buttons: Strictly separated for Admin vs Customer */}
                {isAdmin ? (
                  <div className="pt-2">
                    <Link
                      to={`/admin?edit=${product.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-amber-600 transition"
                    >
                      <Pencil className="h-4 w-4" />
                      Chỉnh sửa sản phẩm này
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row pt-1">
                    <button
                      disabled={selectedVariant.stock <= 0}
                      onClick={() => handleAddToCart(true)}
                      className="flex-1 rounded-xl bg-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300 transition"
                    >
                      Mua ngay
                    </button>
                    <button
                      disabled={selectedVariant.stock <= 0}
                      onClick={() => handleAddToCart(false)}
                      className="flex items-center justify-center gap-2 rounded-xl border-2 border-blue-600 px-6 py-3.5 text-sm font-bold text-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 transition"
                    >
                      {addedToast ? (
                        <>
                          <Check className="h-4 w-4" />
                          Đã thêm vào giỏ
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-4 w-4" />
                          Thêm vào giỏ
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Technical Specs 2-column table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                <Cpu className="h-5 w-5 text-blue-600" />
                Thông số kỹ thuật chi tiết
              </h2>
              <dl className="divide-y divide-slate-100 text-sm">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-3 py-2.5 gap-4">
                    <dt className="font-semibold text-slate-500">{key}</dt>
                    <dd className="col-span-2 font-medium text-slate-900">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-slate-200 pt-8">
          <h2 className="mb-5 text-xl font-extrabold text-slate-900">
            Sản phẩm cùng hãng {product.category_name}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
