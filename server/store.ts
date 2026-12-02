import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BRANDS, CATEGORIES, PRODUCTS, SELLERS } from '../src/data/fixtures/catalog.ts';
import type {
  AdminAnalytics,
  AppNotification,
  Brand,
  Category,
  Order,
  OrderStatus,
  Product,
  Seller,
  UserProfile,
} from '../src/types/commerce.ts';
import { getSupabaseAdmin, isSupabaseConfigured } from './supabaseClient.ts';
import { hashPassword, verifyPassword } from './auth.ts';

type StoredUser = UserProfile & { passwordHash: string };

type LocalDbState = {
  categories: Category[];
  brands: Brand[];
  sellers: Seller[];
  products: Product[];
  users: StoredUser[];
  favorites: Record<string, string[]>; // userId -> productId[]
  orders: Order[];
  notifications: AppNotification[];
};

const DB_FILE_PATH = path.resolve('/tmp/nilecart-db.json');

function createInitialSampleOrders(): Order[] {
  const now = Date.now();
  const day = 86400000;
  return [
    {
      id: 'NC-2026-1041',
      userId: null,
      customerName: 'Tarek El-Masry (Sample)',
      customerEmail: 'tarek.sample@example.com',
      customerPhone: '01012345678',
      governorate: 'Cairo (Demo)',
      address: '14 Al-Thawra St, Heliopolis',
      building: 'Apt 6',
      deliveryOption: 'express',
      paymentMethod: 'cod',
      subtotal: 34999,
      shippingFee: 165,
      total: 35164,
      status: 'delivered',
      trackingCode: 'NILE-EG-88410',
      statusNote: 'Delivered to recipient in Heliopolis.',
      items: [
        {
          productId: 'lap-001',
          slug: 'vertex-air-14-ryzen7-16gb',
          title: 'Vertex Air 14 Ultrabook, 14-inch 2.8K, 16GB RAM, 512GB SSD',
          image: '/images/products/laptop-ultra.svg',
          variantId: 'lap-001-16-512',
          variantLabel: '16GB RAM / 512GB SSD',
          unitPrice: 34999,
          quantity: 1,
          lineTotal: 34999,
        },
      ],
      createdAt: new Date(now - 5 * day).toISOString(),
      updatedAt: new Date(now - 3 * day).toISOString(),
    },
    {
      id: 'NC-2026-1042',
      userId: null,
      customerName: 'Nourhan Adel (Sample)',
      customerEmail: 'nourhan.sample@example.com',
      customerPhone: '01122334455',
      governorate: 'Giza (Demo)',
      address: '22 Mohi El-Din Abu El-Ezz, Dokki',
      building: 'Floor 3',
      deliveryOption: 'standard',
      paymentMethod: 'card_demo',
      subtotal: 25389,
      shippingFee: 0,
      total: 25389,
      status: 'shipped',
      trackingCode: 'NILE-EG-88429',
      statusNote: 'Dispatched from 6th of October hub.',
      items: [
        {
          productId: 'mob-001',
          slug: 'nova-x5-pro-256gb',
          title: 'Nova X5 Pro 5G Dual-SIM Smartphone, 256GB',
          image: '/images/products/phone-flagship.svg',
          variantId: 'mob-001-256-blk',
          variantLabel: '256GB / Obsidian Black',
          unitPrice: 18499,
          quantity: 1,
          lineTotal: 18499,
        },
        {
          productId: 'aud-001',
          slug: 'pulse-studio-anc-headphones',
          title: 'Pulse Acoustics Studio ANC Wireless Headphones',
          image: '/images/products/headphones-anc.svg',
          variantId: 'aud-001-blk',
          variantLabel: 'Matte Charcoal',
          unitPrice: 6890,
          quantity: 1,
          lineTotal: 6890,
        },
      ],
      createdAt: new Date(now - 2 * day).toISOString(),
      updatedAt: new Date(now - 1 * day).toISOString(),
    },
    {
      id: 'NC-2026-1043',
      userId: null,
      customerName: 'Karim Mansour (Sample)',
      customerEmail: 'karim.sample@example.com',
      customerPhone: '01299887766',
      governorate: 'Alexandria (Demo)',
      address: '8 Corniche Rd, Stanley',
      building: 'Suite 12',
      deliveryOption: 'standard',
      paymentMethod: 'cod',
      subtotal: 28900,
      shippingFee: 0,
      total: 28900,
      status: 'processing',
      trackingCode: 'NILE-EG-88451',
      statusNote: 'Quality inspection & protective packaging in progress.',
      items: [
        {
          productId: 'gam-001',
          slug: 'arcade-station-x-1tb-console',
          title: 'ArcadeForge Station X 4K Gaming Console, 1TB SSD',
          image: '/images/products/console-gaming.svg',
          unitPrice: 28900,
          quantity: 1,
          lineTotal: 28900,
        },
      ],
      createdAt: new Date(now - 1 * day).toISOString(),
      updatedAt: new Date(now - 12 * 3600 * 1000).toISOString(),
    },
    {
      id: 'NC-2026-1044',
      userId: null,
      customerName: 'Salma Hassan (Sample)',
      customerEmail: 'salma.sample@example.com',
      customerPhone: '01555443322',
      governorate: 'Cairo (Demo)',
      address: '45 Abbas El-Akkad, Nasr City',
      building: 'Apt 9',
      deliveryOption: 'standard',
      paymentMethod: 'cod',
      subtotal: 23999,
      shippingFee: 0,
      total: 23999,
      status: 'pending',
      trackingCode: 'NILE-EG-88477',
      statusNote: 'Awaiting merchant confirmation.',
      items: [
        {
          productId: 'tv-001',
          slug: 'lumina-qled-55-4k-smart',
          title: 'Lumina Vision 55-inch 4K QLED Smart TV with Dolby Vision',
          image: '/images/products/tv-qled.svg',
          variantId: 'tv-001-55',
          variantLabel: '55-inch QLED',
          unitPrice: 23999,
          quantity: 1,
          lineTotal: 23999,
        },
      ],
      createdAt: new Date(now - 3 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 3600 * 1000).toISOString(),
    },
  ];
}

function loadLocalDb(): LocalDbState {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as LocalDbState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed below
  }
  const initial: LocalDbState = {
    categories: structuredClone(CATEGORIES),
    brands: structuredClone(BRANDS),
    sellers: structuredClone(SELLERS),
    products: structuredClone(PRODUCTS),
    users: [],
    favorites: {},
    orders: createInitialSampleOrders(),
    notifications: [],
  };
  saveLocalDb(initial);
  return initial;
}

function saveLocalDb(state: LocalDbState) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore ephemeral fs write errors
  }
}

let localDb: LocalDbState = loadLocalDb();

function mapSupabaseProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    brandId: String(row.brand_id),
    categoryId: String(row.category_id),
    sellerId: String(row.seller_id),
    price: Number(row.price),
    oldPrice: row.old_price != null ? Number(row.old_price) : undefined,
    currency: 'EGP',
    rating: row.rating != null ? Number(row.rating) : undefined,
    reviewCount: row.review_count != null ? Number(row.review_count) : undefined,
    image: String(row.image),
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : [String(row.image)],
    shortDescription: String(row.short_description || ''),
    description: String(row.description || ''),
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    specifications:
      row.specifications && typeof row.specifications === 'object'
        ? (row.specifications as Record<string, string>)
        : {},
    keywords: Array.isArray(row.keywords) ? (row.keywords as string[]) : [],
    variants: Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : undefined,
    badge: (row.badge as Product['badge']) || undefined,
    stockCount: row.stock_count != null ? Number(row.stock_count) : 10,
    stockStatus: row.stock_status === 'out-of-stock' ? 'out-of-stock' : 'in-stock',
    deliveryLabel: row.delivery_label ? String(row.delivery_label) : undefined,
    isFeatured: Boolean(row.is_featured),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapSupabaseOrder(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    governorate: String(row.governorate),
    address: String(row.address),
    building: String(row.building || ''),
    deliveryOption: row.delivery_option === 'express' ? 'express' : 'standard',
    paymentMethod: row.payment_method === 'card_demo' ? 'card_demo' : 'cod',
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    total: Number(row.total),
    status: row.status as OrderStatus,
    trackingCode: String(row.tracking_code || ''),
    statusNote: String(row.status_note || ''),
    items: Array.isArray(row.items) ? row.items : [],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
  };
}

export async function ensureSupabaseSeeded(): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  try {
    const { count, error } = await sb
      .from('products')
      .select('id', { count: 'exact', head: true });
    if (error || (count ?? 0) > 0) return;

    await sb.from('categories').upsert(
      CATEGORIES.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        image: c.image,
        sort_order: c.sortOrder,
      }))
    );
    await sb.from('brands').upsert(BRANDS.map((b) => ({ id: b.id, name: b.name, slug: b.slug })));
    await sb
      .from('sellers')
      .upsert(SELLERS.map((s) => ({ id: s.id, display_name: s.displayName, is_demo_seller: true })));
    await sb.from('products').upsert(
      PRODUCTS.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        brand_id: p.brandId,
        category_id: p.categoryId,
        seller_id: p.sellerId,
        price: p.price,
        old_price: p.oldPrice ?? null,
        currency: p.currency,
        rating: p.rating ?? null,
        review_count: p.reviewCount ?? null,
        image: p.image,
        gallery: p.gallery,
        short_description: p.shortDescription,
        description: p.description,
        features: p.features,
        specifications: p.specifications,
        keywords: p.keywords,
        variants: p.variants ?? [],
        badge: p.badge ?? null,
        stock_count: p.stockCount ?? 10,
        stock_status: p.stockStatus,
        delivery_label: p.deliveryLabel ?? null,
        is_featured: Boolean(p.isFeatured),
      }))
    );
  } catch {
    // Table may not be migrated yet in Supabase; fallback stays safe
  }
}

export const store = {
  async getCatalog(): Promise<{
    categories: Category[];
    brands: Brand[];
    sellers: Seller[];
    products: Product[];
  }> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const [cats, brs, sls, prods] = await Promise.all([
          sb.from('categories').select('*').order('sort_order', { ascending: true }),
          sb.from('brands').select('*'),
          sb.from('sellers').select('*'),
          sb.from('products').select('*').order('created_at', { ascending: false }),
        ]);
        if (!cats.error && !prods.error && (prods.data?.length ?? 0) > 0) {
          return {
            categories: (cats.data ?? []).map((c) => ({
              id: c.id,
              slug: c.slug,
              name: c.name,
              description: c.description || '',
              image: c.image,
              sortOrder: c.sort_order ?? 0,
            })),
            brands: (brs.data ?? []).map((b) => ({ id: b.id, name: b.name, slug: b.slug })),
            sellers: (sls.data ?? []).map((s) => ({
              id: s.id,
              displayName: s.display_name,
              isDemoSeller: true as const,
            })),
            products: (prods.data ?? []).map(mapSupabaseProduct),
          };
        }
      } catch {
        // Fallback to localDb if tables aren't created yet
      }
    }
    return {
      categories: localDb.categories,
      brands: localDb.brands,
      sellers: localDb.sellers,
      products: localDb.products,
    };
  },

  async hasAnyAdmin(): Promise<boolean> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { count } = await sb
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'admin');
        if (typeof count === 'number') return count > 0;
      } catch {
        // fallback
      }
    }
    return localDb.users.some((u) => u.role === 'admin');
  },

  async createUser(params: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    role?: 'customer' | 'admin';
  }): Promise<UserProfile> {
    const cleanEmail = params.email.trim().toLowerCase();
    const role = params.role === 'admin' ? 'admin' : 'customer';

    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.auth.admin.createUser({
        email: cleanEmail,
        password: params.password,
        email_confirm: true,
        user_metadata: {
          full_name: params.fullName.trim(),
          phone: params.phone.trim(),
          role,
        },
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Unable to create user');
      }
      await sb.from('profiles').upsert({
        id: data.user.id,
        email: cleanEmail,
        full_name: params.fullName.trim(),
        phone: params.phone.trim(),
        role,
        governorate: 'Cairo (Demo)',
        address: '',
        push_enabled: true,
      });
      return {
        id: data.user.id,
        email: cleanEmail,
        fullName: params.fullName.trim(),
        phone: params.phone.trim(),
        role,
        governorate: 'Cairo (Demo)',
        address: '',
        pushEnabled: true,
        emailVerified2fa: false,
        createdAt: new Date().toISOString(),
      };
    }

    if (localDb.users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID().slice(0, 12)}`,
      email: cleanEmail,
      fullName: params.fullName.trim(),
      phone: params.phone.trim(),
      role,
      governorate: 'Cairo (Demo)',
      address: '',
      pushEnabled: true,
      emailVerified2fa: false,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(params.password),
    };
    localDb.users.push(newUser);
    saveLocalDb(localDb);
    const { passwordHash: _omit, ...profile } = newUser;
    return profile;
  },

  async authenticateLocalUser(email: string, password: string): Promise<UserProfile | null> {
    const cleanEmail = email.trim().toLowerCase();
    const user = localDb.users.find((u) => u.email === cleanEmail);
    if (!user) return null;
    if (!verifyPassword(password, user.passwordHash)) return null;
    const { passwordHash: _omit, ...profile } = user;
    return profile;
  },

  async getUserById(userId: string): Promise<UserProfile | null> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle();
        if (data) {
          let verified2fa = Boolean(data.email_verified_2fa);
          if (!verified2fa && data.email_verified_2fa === undefined) {
            const { data: authData } = await sb.auth.admin.getUserById(userId);
            verified2fa = Boolean(authData?.user?.user_metadata?.email_verified_2fa);
          }
          return {
            id: data.id,
            email: data.email,
            fullName: data.full_name || '',
            phone: data.phone || '',
            role: data.role === 'admin' ? 'admin' : 'customer',
            governorate: data.governorate || 'Cairo (Demo)',
            address: data.address || '',
            pushEnabled: Boolean(data.push_enabled),
            emailVerified2fa: verified2fa,
            createdAt: data.created_at,
          };
        }
      } catch {
        // fallback
      }
    }
    const user = localDb.users.find((u) => u.id === userId);
    if (!user) return null;
    const { passwordHash: _omit, ...profile } = user;
    return profile;
  },

  async getUserByEmail(email: string): Promise<UserProfile | null> {
    const cleanEmail = email.trim().toLowerCase();
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb.from('profiles').select('*').eq('email', cleanEmail).maybeSingle();
        if (data) {
          let verified2fa = Boolean(data.email_verified_2fa);
          if (!verified2fa && data.email_verified_2fa === undefined) {
            const { data: authData } = await sb.auth.admin.getUserById(data.id);
            verified2fa = Boolean(authData?.user?.user_metadata?.email_verified_2fa);
          }
          return {
            id: data.id,
            email: data.email,
            fullName: data.full_name || '',
            phone: data.phone || '',
            role: data.role === 'admin' ? 'admin' : 'customer',
            governorate: data.governorate || 'Cairo (Demo)',
            address: data.address || '',
            pushEnabled: Boolean(data.push_enabled),
            emailVerified2fa: verified2fa,
            createdAt: data.created_at,
          };
        }
      } catch {
        // fallback
      }
    }
    const user = localDb.users.find((u) => u.email === cleanEmail);
    if (!user) return null;
    const { passwordHash: _omit, ...profile } = user;
    return profile;
  },

  async markUserEmail2faVerified(userId: string): Promise<UserProfile | null> {
    const sb = getSupabaseAdmin();
    if (sb) {
      let authVerified = false;
      try {
        const { data: authData } = await sb.auth.admin.getUserById(userId);
        if (authData?.user) {
          const { error: metaErr } = await sb.auth.admin.updateUserById(userId, {
            user_metadata: {
              ...(authData.user.user_metadata || {}),
              email_verified_2fa: true,
            },
          });
          if (!metaErr) authVerified = true;
        }
      } catch {
        // ignore metadata update error
      }

      try {
        const { data, error } = await sb
          .from('profiles')
          .update({ email_verified_2fa: true })
          .eq('id', userId)
          .select('*')
          .single();
        if (!error && data) {
          return {
            id: data.id,
            email: data.email,
            fullName: data.full_name || '',
            phone: data.phone || '',
            role: data.role === 'admin' ? 'admin' : 'customer',
            governorate: data.governorate || 'Cairo (Demo)',
            address: data.address || '',
            pushEnabled: Boolean(data.push_enabled),
            emailVerified2fa: true,
            createdAt: data.created_at,
          };
        }
      } catch {
        // Column may not be added on an older Supabase schema
      }

      const existing = await this.getUserById(userId);
      if (existing) {
        return { ...existing, emailVerified2fa: existing.emailVerified2fa || authVerified };
      }
    }
    const idx = localDb.users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      localDb.users[idx] = { ...localDb.users[idx], emailVerified2fa: true };
      saveLocalDb(localDb);
      const { passwordHash: _omit, ...profile } = localDb.users[idx];
      return profile;
    }
    return await this.getUserById(userId);
  },

  async updateUserProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'governorate' | 'address' | 'pushEnabled'>>
  ): Promise<UserProfile | null> {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb
        .from('profiles')
        .update({
          ...(patch.fullName !== undefined ? { full_name: patch.fullName } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
          ...(patch.governorate !== undefined ? { governorate: patch.governorate } : {}),
          ...(patch.address !== undefined ? { address: patch.address } : {}),
          ...(patch.pushEnabled !== undefined ? { push_enabled: patch.pushEnabled } : {}),
        })
        .eq('id', userId)
        .select('*')
        .single();
      if (!error && data) {
        return {
          id: data.id,
          email: data.email,
          fullName: data.full_name || '',
          phone: data.phone || '',
          role: data.role === 'admin' ? 'admin' : 'customer',
          governorate: data.governorate || 'Cairo (Demo)',
          address: data.address || '',
          pushEnabled: Boolean(data.push_enabled),
          createdAt: data.created_at,
        };
      }
    }
    const idx = localDb.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    localDb.users[idx] = { ...localDb.users[idx], ...patch };
    saveLocalDb(localDb);
    const { passwordHash: _omit, ...profile } = localDb.users[idx];
    return profile;
  },

  async getFavorites(userId: string): Promise<string[]> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb.from('favorites').select('product_id').eq('user_id', userId);
        if (data) return data.map((r) => String(r.product_id));
      } catch {
        // fallback
      }
    }
    return localDb.favorites[userId] ?? [];
  },

  async toggleFavorite(userId: string, productId: string): Promise<{ favorites: string[]; added: boolean }> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data: existing } = await sb
          .from('favorites')
          .select('product_id')
          .eq('user_id', userId)
          .eq('product_id', productId)
          .maybeSingle();
        if (existing) {
          await sb.from('favorites').delete().eq('user_id', userId).eq('product_id', productId);
        } else {
          await sb.from('favorites').insert({ user_id: userId, product_id: productId });
        }
        const list = await this.getFavorites(userId);
        return { favorites: list, added: !existing };
      } catch {
        // fallback
      }
    }
    const current = localDb.favorites[userId] ?? [];
    const exists = current.includes(productId);
    const next = exists ? current.filter((id) => id !== productId) : [...current, productId];
    localDb.favorites[userId] = next;
    saveLocalDb(localDb);
    return { favorites: next, added: !exists };
  },

  async createOrder(order: Order): Promise<Order> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('orders')
          .insert({
            id: order.id,
            user_id: order.userId ?? null,
            customer_name: order.customerName,
            customer_email: order.customerEmail,
            customer_phone: order.customerPhone,
            governorate: order.governorate,
            address: order.address,
            building: order.building ?? '',
            delivery_option: order.deliveryOption,
            payment_method: order.paymentMethod,
            subtotal: order.subtotal,
            shipping_fee: order.shippingFee,
            total: order.total,
            status: order.status,
            tracking_code: order.trackingCode,
            status_note: order.statusNote,
            items: order.items,
          })
          .select('*')
          .single();
        if (!error && data) return mapSupabaseOrder(data);
      } catch {
        // fallback
      }
    }
    localDb.orders.unshift(order);
    saveLocalDb(localDb);
    return order;
  },

  async getOrdersByUser(userId: string): Promise<Order[]> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb
          .from('orders')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (data) return data.map(mapSupabaseOrder);
      } catch {
        // fallback
      }
    }
    return localDb.orders.filter((o) => o.userId === userId);
  },

  async getOrderById(orderId: string): Promise<Order | null> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb.from('orders').select('*').eq('id', orderId).maybeSingle();
        if (data) return mapSupabaseOrder(data);
      } catch {
        // fallback
      }
    }
    return localDb.orders.find((o) => o.id === orderId) ?? null;
  },

  async getAllOrders(): Promise<Order[]> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false });
        if (data) return data.map(mapSupabaseOrder);
      } catch {
        // fallback
      }
    }
    return localDb.orders;
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    statusNote?: string
  ): Promise<Order | null> {
    const now = new Date().toISOString();
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('orders')
          .update({
            status,
            ...(statusNote !== undefined ? { status_note: statusNote } : {}),
            updated_at: now,
          })
          .eq('id', orderId)
          .select('*')
          .single();
        if (!error && data) return mapSupabaseOrder(data);
      } catch {
        // fallback
      }
    }
    const idx = localDb.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    localDb.orders[idx] = {
      ...localDb.orders[idx],
      status,
      statusNote: statusNote !== undefined ? statusNote : localDb.orders[idx].statusNote,
      updatedAt: now,
    };
    saveLocalDb(localDb);
    return localDb.orders[idx];
  },

  async createNotification(notification: AppNotification): Promise<AppNotification> {
    const sb = getSupabaseAdmin();
    if (sb && notification.userId) {
      try {
        await sb.from('notifications').insert({
          id: notification.id,
          user_id: notification.userId,
          order_id: notification.orderId,
          title: notification.title,
          message: notification.message,
          status: notification.status,
          read: notification.read,
        });
      } catch {
        // fallback
      }
    }
    localDb.notifications.unshift(notification);
    saveLocalDb(localDb);
    return notification;
  },

  async getNotifications(userId: string): Promise<AppNotification[]> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { data } = await sb
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30);
        if (data) {
          return data.map((n) => ({
            id: String(n.id),
            userId: String(n.user_id),
            orderId: String(n.order_id),
            title: String(n.title),
            message: String(n.message),
            status: n.status as OrderStatus,
            read: Boolean(n.read),
            createdAt: String(n.created_at),
          }));
        }
      } catch {
        // fallback
      }
    }
    return localDb.notifications.filter((n) => n.userId === userId).slice(0, 30);
  },

  async markNotificationsRead(userId: string): Promise<void> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        await sb.from('notifications').update({ read: true }).eq('user_id', userId);
      } catch {
        // fallback
      }
    }
    localDb.notifications = localDb.notifications.map((n) =>
      n.userId === userId ? { ...n, read: true } : n
    );
    saveLocalDb(localDb);
  },

  async upsertProduct(product: Product): Promise<Product> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        await sb.from('products').upsert({
          id: product.id,
          slug: product.slug,
          title: product.title,
          brand_id: product.brandId,
          category_id: product.categoryId,
          seller_id: product.sellerId,
          price: product.price,
          old_price: product.oldPrice ?? null,
          currency: product.currency,
          rating: product.rating ?? null,
          review_count: product.reviewCount ?? null,
          image: product.image,
          gallery: product.gallery,
          short_description: product.shortDescription,
          description: product.description,
          features: product.features,
          specifications: product.specifications,
          keywords: product.keywords,
          variants: product.variants ?? [],
          badge: product.badge ?? null,
          stock_count: product.stockCount ?? 15,
          stock_status: product.stockStatus,
          delivery_label: product.deliveryLabel ?? null,
          is_featured: Boolean(product.isFeatured),
        });
      } catch {
        // fallback
      }
    }
    const idx = localDb.products.findIndex((p) => p.id === product.id);
    if (idx === -1) {
      localDb.products.unshift(product);
    } else {
      localDb.products[idx] = product;
    }
    saveLocalDb(localDb);
    return product;
  },

  async deleteProduct(productId: string): Promise<void> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        await sb.from('products').delete().eq('id', productId);
      } catch {
        // fallback
      }
    }
    localDb.products = localDb.products.filter((p) => p.id !== productId);
    saveLocalDb(localDb);
  },

  async upsertCategory(category: Category): Promise<Category> {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        await sb.from('categories').upsert({
          id: category.id,
          slug: category.slug,
          name: category.name,
          description: category.description,
          image: category.image,
          sort_order: category.sortOrder,
        });
      } catch {
        // fallback
      }
    }
    const idx = localDb.categories.findIndex((c) => c.id === category.id);
    if (idx === -1) {
      localDb.categories.push(category);
    } else {
      localDb.categories[idx] = category;
    }
    localDb.categories.sort((a, b) => a.sortOrder - b.sortOrder);
    saveLocalDb(localDb);
    return category;
  },

  async getAnalytics(activeUsersNow: number): Promise<AdminAnalytics> {
    const [{ categories, products }, orders] = await Promise.all([
      this.getCatalog(),
      this.getAllOrders(),
    ]);

    let registeredUsers = localDb.users.length;
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { count } = await sb
          .from('profiles')
          .select('id', { count: 'exact', head: true });
        if (typeof count === 'number') registeredUsers = count;
      } catch {
        // fallback
      }
    }

    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = activeOrders.reduce((acc, o) => acc + o.total, 0);

    const ordersByStatus: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
    }

    const inStockCount = products.filter((p) => p.stockStatus === 'in-stock').length;
    const outOfStockCount = products.filter((p) => p.stockStatus === 'out-of-stock').length;
    const lowStockCount = products.filter(
      (p) => p.stockStatus === 'in-stock' && (p.stockCount ?? 15) <= 8
    ).length;

    const productCatMap = new Map(products.map((p) => [p.id, p.categoryId]));
    const catNameMap = new Map(categories.map((c) => [c.id, c.name]));
    const catStats = new Map<string, { revenue: number; units: number }>();
    for (const c of categories) {
      catStats.set(c.id, { revenue: 0, units: 0 });
    }
    for (const o of activeOrders) {
      for (const item of o.items) {
        const catId = productCatMap.get(item.productId) || 'accessories';
        const cur = catStats.get(catId) ?? { revenue: 0, units: 0 };
        cur.revenue += item.lineTotal;
        cur.units += item.quantity;
        catStats.set(catId, cur);
      }
    }

    const revenueByCategory = Array.from(catStats.entries())
      .map(([categoryId, val]) => ({
        categoryId,
        categoryName: catNameMap.get(categoryId) || categoryId,
        revenue: val.revenue,
        units: val.units,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    // 7-day daily sales rollup
    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dailyMap.set(d, { revenue: 0, orders: 0 });
    }
    for (const o of activeOrders) {
      const key = o.createdAt.slice(0, 10);
      if (dailyMap.has(key)) {
        const cur = dailyMap.get(key)!;
        cur.revenue += o.total;
        cur.orders += 1;
      }
    }
    const dailySales = Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      revenue: val.revenue,
      orders: val.orders,
    }));

    return {
      totalRevenue,
      totalOrders: orders.length,
      activeUsersNow: Math.max(1, activeUsersNow),
      registeredUsers,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      ordersByStatus,
      revenueByCategory,
      dailySales,
    };
  },

  isUsingSupabase(): boolean {
    return isSupabaseConfigured();
  },
};
