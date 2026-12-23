export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  role: 'customer' | 'admin';
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  color: string;
  color_hex: string;
  ram: string;
  storage: string;
  price: number;
  original_price: number | null;
  stock: number;
  image_url?: string | null;
}

export interface Product {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  description: string;
  specs: Record<string, string>;
  image_url: string;
  badge?: string | null;
  rating?: number;
  sold_count?: number;
  is_featured: number;
  is_active: number;
  min_price: number;
  max_price: number;
  total_stock: number;
  variants: ProductVariant[];
}

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  color: string;
  ram: string;
  storage: string;
  price: number;
  quantity: number;
  maxStock: number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

export interface OrderItem {
  id?: string;
  variant_id: string;
  product_name: string;
  variant_label: string;
  unit_price: number;
  quantity: number;
}

export interface Order {
  id: string;
  user_id?: string;
  user_email?: string;
  status: OrderStatus;
  total_amount: number;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  note: string | null;
  idempotency_key: string;
  created_at: string;
  items: OrderItem[];
}
