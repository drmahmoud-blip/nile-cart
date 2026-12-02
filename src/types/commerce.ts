export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  parentId?: string;
  image: string;
  sortOrder: number;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
  logo?: string;
};

export type Seller = {
  id: string;
  displayName: string;
  isDemoSeller: true;
};

export type ProductVariant = {
  id: string;
  label: string;
  attributes: Record<string, string>;
  priceDelta: number;
  sku: string;
  stockStatus: 'in-stock' | 'out-of-stock';
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  brandId: string;
  categoryId: string;
  sellerId: string;
  price: number;
  oldPrice?: number;
  currency: 'EGP';
  rating?: number;
  reviewCount?: number;
  image: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  keywords: string[];
  variants?: ProductVariant[];
  badge?: 'deal' | 'new' | 'bestseller';
  stockCount?: number;
  stockStatus: 'in-stock' | 'out-of-stock';
  deliveryLabel?: string;
  isFeatured?: boolean;
  createdAt: string;
};

export type Promotion = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  placement: 'hero' | 'category' | 'product-rail';
  active: boolean;
};

export type CartItem = {
  productId: string;
  variantId?: string;
  quantity: number;
};

export type CartState = {
  items: CartItem[];
};

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type OrderItemSnapshot = {
  productId: string;
  slug: string;
  title: string;
  image: string;
  variantId?: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: string;
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  governorate: string;
  address: string;
  building?: string;
  deliveryOption: 'standard' | 'express';
  paymentMethod: 'cod' | 'card_demo';
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  trackingCode: string;
  statusNote: string;
  items: OrderItemSnapshot[];
  createdAt: string;
  updatedAt: string;
};

export type UserRole = 'customer' | 'admin';

export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  governorate: string;
  address: string;
  pushEnabled: boolean;
  emailVerified2fa?: boolean;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  userId: string;
  orderId: string;
  title: string;
  message: string;
  status: OrderStatus;
  read: boolean;
  createdAt: string;
};

export type AdminAnalytics = {
  totalRevenue: number;
  totalOrders: number;
  activeUsersNow: number;
  registeredUsers: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  ordersByStatus: Record<OrderStatus, number>;
  revenueByCategory: { categoryId: string; categoryName: string; revenue: number; units: number }[];
  dailySales: { date: string; revenue: number; orders: number }[];
};

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc' | 'newest';

export type FilterState = {
  categoryId?: string;
  brandIds: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly: boolean;
  attributes: Record<string, string[]>;
  sort: SortOption;
};
