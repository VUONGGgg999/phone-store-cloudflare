import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ShoppingCart, ShieldCheck, Cpu } from 'lucide-react';
import { apiFetch, formatVND } from '../lib/api';
import { useCart } from '../context/CartContext';
import type { Product, ProductVariant } from '../types';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedToast, setAddedToast] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<{ product: Product }>(`/api/products/${id}`)
      .then(({ data }) => {
        setProduct(data.product);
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

  const handleAddToCart = (buyNow = false) => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      imageUrl: product.image_url,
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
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
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <img
              src={product.image_url}
              alt={product.name}
              className="mx-auto h-80 w-full object-contain"
            />
            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Bảo hành chính hãng 12 tháng • Đổi mới 30 ngày
            </div>
          </div>
        </div>

        {/* Right Info & Variants */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              {product.category_name}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{product.name}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
          </div>

          {selectedVariant && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-red-600">
                  {formatVND(selectedVariant.price)}
                </span>
                {selectedVariant.original_price && (
                  <span className="text-base text-slate-400 line-through">
                    {formatVND(selectedVariant.original_price)}
                  </span>
                )}
              </div>
              <div className="mt-1 text-sm">
                SKU: <span className="font-mono text-slate-600">{selectedVariant.sku}</span> •{' '}
                <span
                  className={
                    selectedVariant.stock > 0
                      ? 'font-semibold text-emerald-600'
                      : 'font-semibold text-red-600'
                  }
                >
                  {selectedVariant.stock > 0
                    ? `Còn ${selectedVariant.stock} sản phẩm`
                    : 'Tạm hết hàng'}
                </span>
              </div>

              {/* Variant Selector */}
              <div className="mt-5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chọn phiên bản (Màu sắc & Dung lượng)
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
                            ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-5 w-5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: v.color_hex }}
                          />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {v.ram} / {v.storage}
                            </div>
                            <div className="text-xs text-slate-500">{v.color}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-red-600">{formatVND(v.price)}</div>
                          <div className="text-[11px] text-slate-400">
                            {v.stock > 0 ? `Còn ${v.stock}` : 'Hết'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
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
            </div>
          )}

          {/* Technical Specs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
              <Cpu className="h-5 w-5 text-blue-600" />
              Thông số kỹ thuật
            </h2>
            <dl className="divide-y divide-slate-100 text-sm">
              {Object.entries(product.specs).map(([key, val]) => (
                <div key={key} className="grid grid-cols-3 py-2.5">
                  <dt className="font-medium text-slate-500">{key}</dt>
                  <dd className="col-span-2 font-medium text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
