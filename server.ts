import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { calculateCartSummary } from './src/lib/cartCalculations.ts';
import { ORDER_STATUS_LABELS } from './src/config/store.ts';
import { validateTwoFactorCodeFormat } from './src/lib/twoFactor.ts';
import type { Category, Order, OrderStatus, Product, UserProfile } from './src/types/commerce.ts';
import { safeComparePasscode, signSessionToken, verifySessionToken } from './server/auth.ts';
import { ensureSupabaseSeeded, store } from './server/store.ts';
import { getSupabaseAdmin, getSupabaseEnv, getSupabasePublic, isSupabaseConfigured } from './server/supabaseClient.ts';
import { createAndSendTwoFactorChallenge, verifyTwoFactorChallenge } from './server/twoFactor.ts';

const PORT = Number(process.env.PORT || 3000);
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

type AuthedRequest = Request & { user?: UserProfile };

async function resolveBearerUser(token: string): Promise<UserProfile | null> {
  if (!token) return null;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.auth.getUser(token);
      if (!error && data.user) {
        const profile = await store.getUserById(data.user.id);
        if (profile) return profile;
      }
    }
  }
  const verified = verifySessionToken(token);
  if (!verified) return null;
  return await store.getUserById(verified.sub);
}

async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const user = await resolveBearerUser(token);
    if (user) req.user = user;
  }
  next();
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const user = await resolveBearerUser(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  req.user = user;
  next();
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  await requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

async function startServer() {
  await Promise.race([
    ensureSupabaseSeeded().catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, 4000)),
  ]);

  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  type ClientMeta = { ws: WebSocket; userId: string | null; role: 'guest' | 'customer' | 'admin' };
  const clients = new Set<ClientMeta>();

  function broadcastPresence() {
    const count = Math.max(1, clients.size);
    const msg = JSON.stringify({ type: 'presence:update', activeUsersNow: count });
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN && c.role === 'admin') {
        c.ws.send(msg);
      }
    }
  }

  function broadcastToUser(userId: string | null | undefined, payload: unknown) {
    const msg = JSON.stringify(payload);
    for (const c of clients) {
      if (c.ws.readyState !== WebSocket.OPEN) continue;
      if (userId && c.userId === userId) {
        c.ws.send(msg);
      } else if (c.role === 'admin') {
        c.ws.send(msg);
      }
    }
  }

  function broadcastCatalogRefresh() {
    const msg = JSON.stringify({ type: 'catalog:updated' });
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(msg);
      }
    }
  }

  wss.on('connection', (ws) => {
    const meta: ClientMeta = { ws, userId: null, role: 'guest' };
    clients.add(meta);
    broadcastPresence();

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type === 'auth' && typeof msg.token === 'string') {
          const user = await resolveBearerUser(msg.token);
          if (user) {
            meta.userId = user.id;
            meta.role = user.role;
            ws.send(JSON.stringify({ type: 'auth:ack', userId: user.id, role: user.role }));
            broadcastPresence();
          }
        }
      } catch {
        // Ignore malformed ws message
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      broadcastPresence();
    });
  });

  // Public health & client config (strictly public Supabase URL/Anon Key, never service role key)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, supabaseConnected: isSupabaseConfigured() });
  });

  app.get('/api/config', (_req, res) => {
    const { url, anonKey } = getSupabaseEnv();
    res.json({
      supabaseConnected: isSupabaseConfigured(),
      supabaseUrl: isSupabaseConfigured() ? url : null,
      supabaseAnonKey: isSupabaseConfigured() ? anonKey : null,
    });
  });

  // Catalog
  app.get('/api/catalog', async (_req, res) => {
    const catalog = await store.getCatalog();
    res.json(catalog);
  });

  // Auth status & registration/login
  app.get('/api/auth/admin-status', async (_req, res) => {
    const hasAdmin = await store.hasAnyAdmin();
    res.json({
      hasAdmin,
      passcodeRequired: Boolean((process.env.ADMIN_PASSCODE || '').trim()),
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, fullName, phone } = req.body ?? {};
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }

      const user = await store.createUser({
        email,
        password,
        fullName,
        phone: typeof phone === 'string' ? phone : '',
        role: 'customer',
      });

      let token: string;
      if (isSupabaseConfigured()) {
        const sbPub = getSupabasePublic();
        const { data, error } = await sbPub!.auth.signInWithPassword({
          email: user.email,
          password,
        });
        if (error || !data.session) {
          res.status(500).json({ error: 'Account created, please sign in.' });
          return;
        }
        token = data.session.access_token;
      } else {
        token = signSessionToken(user);
      }

      res.status(201).json({ token, user });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      if (isSupabaseConfigured()) {
        const sbPub = getSupabasePublic();
        const { data, error } = await sbPub!.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error || !data.session || !data.user) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
        const profile = await store.getUserById(data.user.id);
        if (!profile) {
          res.status(404).json({ error: 'User profile not found.' });
          return;
        }
        res.json({ token: data.session.access_token, user: profile });
        return;
      }

      const user = await store.authenticateLocalUser(email, password);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const token = signSessionToken(user);
      res.json({ token, user });
    } catch {
      res.status(500).json({ error: 'Sign-in failed.' });
    }
  });

  app.post('/api/auth/claim-admin', async (req, res) => {
    try {
      const { email, password, fullName, passcode } = req.body ?? {};
      const configuredPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const hasAdmin = await store.hasAnyAdmin();

      if (configuredPasscode) {
        if (typeof passcode !== 'string' || !safeComparePasscode(passcode, configuredPasscode)) {
          res.status(403).json({ error: 'Invalid admin setup passcode.' });
          return;
        }
      } else if (hasAdmin) {
        res.status(403).json({ error: 'Admin account has already been claimed. Please sign in.' });
        return;
      }

      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Valid admin email required.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const user = await store.createUser({
        email,
        password,
        fullName: typeof fullName === 'string' && fullName.trim() ? fullName : 'Store Administrator',
        phone: '',
        role: 'admin',
      });

      let token: string;
      if (isSupabaseConfigured()) {
        const sbPub = getSupabasePublic();
        const { data } = await sbPub!.auth.signInWithPassword({ email: user.email, password });
        token = data.session?.access_token ?? '';
      } else {
        token = signSessionToken(user);
      }
      res.status(201).json({ token, user });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Admin setup failed.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  // Two-Factor Email Verification (8-character encoded code with digits & special characters)
  app.post('/api/auth/2fa/send', async (req, res) => {
    try {
      const { email } = req.body ?? {};
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please enter a valid registered email address.' });
        return;
      }

      const registeredUser = await store.getUserByEmail(email);
      if (!registeredUser) {
        res.status(404).json({
          error: 'No registered account found for this email address. Please create an account first.',
        });
        return;
      }

      const result = await createAndSendTwoFactorChallenge({
        userId: registeredUser.id,
        email: registeredUser.email,
      });
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      res.json({ ok: true, ...result.data });
    } catch {
      res.status(500).json({ error: 'Unable to send 2FA verification code.' });
    }
  });

  app.post('/api/auth/2fa/verify', optionalAuth, async (req: AuthedRequest, res) => {
    try {
      const { challengeId, code } = req.body ?? {};
      if (typeof challengeId !== 'string' || !challengeId.trim()) {
        res.status(400).json({ error: 'Verification challenge ID is required. Please request a code first.' });
        return;
      }
      if (typeof code !== 'string') {
        res.status(400).json({ error: 'Please enter your 8-character verification code.' });
        return;
      }

      const formatCheck = validateTwoFactorCodeFormat(code);
      if (!formatCheck.valid) {
        res.status(400).json({ error: formatCheck.error || 'Invalid 2FA code format.' });
        return;
      }

      const verified = verifyTwoFactorChallenge(challengeId.trim(), code);
      if (!verified.ok) {
        res.status(verified.status).json({
          error: verified.error,
          ...(verified.attemptsRemaining !== undefined
            ? { attemptsRemaining: verified.attemptsRemaining }
            : {}),
        });
        return;
      }

      const updatedProfile = await store.markUserEmail2faVerified(verified.userId);
      const isSameAuthedUser = req.user && req.user.id === verified.userId;

      res.json({
        verified: true,
        email: verified.email,
        emailVerified2fa: true,
        requiresSignIn: !isSameAuthedUser,
        ...(isSameAuthedUser && updatedProfile ? { user: updatedProfile } : {}),
      });
    } catch {
      res.status(500).json({ error: 'Unable to verify 2FA code.' });
    }
  });

  // User account routes
  app.put('/api/account/profile', requireAuth, async (req: AuthedRequest, res) => {
    const { fullName, phone, governorate, address, pushEnabled } = req.body ?? {};
    const updated = await store.updateUserProfile(req.user!.id, {
      ...(typeof fullName === 'string' ? { fullName: fullName.trim() } : {}),
      ...(typeof phone === 'string' ? { phone: phone.trim() } : {}),
      ...(typeof governorate === 'string' ? { governorate: governorate.trim() } : {}),
      ...(typeof address === 'string' ? { address: address.trim() } : {}),
      ...(typeof pushEnabled === 'boolean' ? { pushEnabled } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ user: updated });
  });

  app.get('/api/account/favorites', requireAuth, async (req: AuthedRequest, res) => {
    const favorites = await store.getFavorites(req.user!.id);
    res.json({ favorites });
  });

  app.post('/api/account/favorites/toggle', requireAuth, async (req: AuthedRequest, res) => {
    const { productId } = req.body ?? {};
    if (typeof productId !== 'string' || !productId) {
      res.status(400).json({ error: 'productId is required.' });
      return;
    }
    const result = await store.toggleFavorite(req.user!.id, productId);
    res.json(result);
  });

  app.get('/api/account/orders', requireAuth, async (req: AuthedRequest, res) => {
    const orders = await store.getOrdersByUser(req.user!.id);
    res.json({ orders });
  });

  app.get('/api/account/notifications', requireAuth, async (req: AuthedRequest, res) => {
    const notifications = await store.getNotifications(req.user!.id);
    res.json({ notifications });
  });

  app.post('/api/account/notifications/read', requireAuth, async (req: AuthedRequest, res) => {
    await store.markNotificationsRead(req.user!.id);
    res.json({ ok: true });
  });

  // Orders & Checkout
  app.post('/api/orders', optionalAuth, async (req: AuthedRequest, res) => {
    try {
      const {
        items,
        customerName,
        customerEmail,
        customerPhone,
        governorate,
        address,
        building,
        deliveryOption,
        paymentMethod,
      } = req.body ?? {};

      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Your cart is empty.' });
        return;
      }
      if (typeof customerName !== 'string' || customerName.trim().length < 2) {
        res.status(400).json({ error: 'Full name is required.' });
        return;
      }
      if (typeof customerEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        res.status(400).json({ error: 'Valid email is required.' });
        return;
      }
      if (typeof customerPhone !== 'string' || customerPhone.replace(/\D/g, '').length < 10) {
        res.status(400).json({ error: 'Valid Egyptian phone number is required.' });
        return;
      }
      if (typeof governorate !== 'string' || !governorate.trim()) {
        res.status(400).json({ error: 'Governorate is required.' });
        return;
      }
      if (typeof address !== 'string' || address.trim().length < 5) {
        res.status(400).json({ error: 'Street address is required.' });
        return;
      }

      const catalog = await store.getCatalog();
      const delOpt = deliveryOption === 'express' ? 'express' : 'standard';
      const summary = calculateCartSummary(items, catalog.products, delOpt);
      if (summary.lines.length === 0) {
        res.status(400).json({ error: 'No valid in-stock items in cart.' });
        return;
      }

      const orderId = `NC-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
      const trackingCode = `NILE-EG-${crypto.randomInt(10000, 99999)}`;
      const now = new Date().toISOString();

      const newOrder: Order = {
        id: orderId,
        userId: req.user?.id ?? null,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        governorate: governorate.trim(),
        address: address.trim(),
        building: typeof building === 'string' ? building.trim() : '',
        deliveryOption: delOpt,
        paymentMethod: paymentMethod === 'card_demo' ? 'card_demo' : 'cod',
        subtotal: summary.subtotal,
        shippingFee: summary.shippingFee,
        total: summary.total,
        status: 'pending',
        trackingCode,
        statusNote: 'Demo order placed and awaiting merchant confirmation.',
        items: summary.lines.map((line) => ({
          productId: line.product.id,
          slug: line.product.slug,
          title: line.product.title,
          image: line.product.image,
          variantId: line.variant?.id,
          variantLabel: line.variant?.label,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.lineTotal,
        })),
        createdAt: now,
        updatedAt: now,
      };

      const savedOrder = await store.createOrder(newOrder);

      if (req.user?.id) {
        const notif = await store.createNotification({
          id: `ntf_${crypto.randomUUID().slice(0, 10)}`,
          userId: req.user.id,
          orderId: savedOrder.id,
          title: `Order ${savedOrder.id} Placed`,
          message: `We received your demo order for ${savedOrder.items.length} item(s). Tracking: ${savedOrder.trackingCode}`,
          status: 'pending',
          read: false,
          createdAt: now,
        });
        broadcastToUser(req.user.id, { type: 'notification:new', notification: notif });
      }
      broadcastToUser(null, { type: 'order:created', order: savedOrder });

      res.status(201).json({ order: savedOrder });
    } catch {
      res.status(500).json({ error: 'Failed to place order.' });
    }
  });

  app.get('/api/orders/:id', optionalAuth, async (req: AuthedRequest, res) => {
    const order = await store.getOrderById(String(req.params.id));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  });

  // Admin Analytics, Orders, Products, Categories & Device Image Upload
  app.get('/api/admin/analytics', requireAdmin, async (_req, res) => {
    const analytics = await store.getAnalytics(clients.size);
    res.json(analytics);
  });

  app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
    const orders = await store.getAllOrders();
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
    const orderId = String(req.params.id);
    const { status, statusNote } = req.body ?? {};
    const validStatuses: OrderStatus[] = [
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
    ];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const updated = await store.updateOrderStatus(
      orderId,
      status,
      typeof statusNote === 'string' ? statusNote.trim() : undefined
    );
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (updated.userId) {
      const label = ORDER_STATUS_LABELS[updated.status] || updated.status;
      const notif = await store.createNotification({
        id: `ntf_${crypto.randomUUID().slice(0, 10)}`,
        userId: updated.userId,
        orderId: updated.id,
        title: `Order ${updated.id}: ${label}`,
        message: updated.statusNote || `Your order status is now "${label}".`,
        status: updated.status,
        read: false,
        createdAt: new Date().toISOString(),
      });
      broadcastToUser(updated.userId, { type: 'notification:new', notification: notif });
    }
    broadcastToUser(updated.userId, { type: 'order:updated', order: updated });

    res.json({ order: updated });
  });

  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    try {
      const { filename, mimeType, dataBase64 } = req.body ?? {};
      const allowed: Record<string, string> = {
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/webp': '.webp',
        'image/svg+xml': '.svg',
      };
      const ext = typeof mimeType === 'string' ? allowed[mimeType] : undefined;
      if (!ext || typeof dataBase64 !== 'string' || !dataBase64) {
        res.status(400).json({ error: 'Please select a valid PNG, JPG, WEBP, or SVG image.' });
        return;
      }
      const cleanBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
        return;
      }

      const rawBase = typeof filename === 'string' ? path.basename(filename, path.extname(filename)) : 'upload';
      const safeStem = rawBase.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32) || 'asset';
      const finalName = `${safeStem}-${crypto.randomUUID().slice(0, 8)}${ext}`;

      const sb = getSupabaseAdmin();
      if (sb) {
        const { error: uploadErr } = await sb.storage
          .from('product-images')
          .upload(finalName, buffer, { contentType: mimeType, upsert: true });
        if (!uploadErr) {
          const { data: pubData } = sb.storage.from('product-images').getPublicUrl(finalName);
          res.json({ url: pubData.publicUrl });
          return;
        }
      }

      const resolved = path.resolve(UPLOAD_DIR, finalName);
      if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file path.' });
        return;
      }
      fs.writeFileSync(resolved, buffer);
      res.json({ url: `/uploads/${finalName}` });
    } catch {
      res.status(500).json({ error: 'Image upload failed.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const body = req.body ?? {};
      const title = String(body.title || '').trim();
      const price = Number(body.price);
      if (!title || !Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'Product title and positive EGP price are required.' });
        return;
      }
      const oldPrice = body.oldPrice ? Number(body.oldPrice) : undefined;
      const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const id = body.id ? String(body.id) : `prd-${crypto.randomUUID().slice(0, 8)}`;
      const stockCount = Math.max(0, Math.floor(Number(body.stockCount ?? 15)));
      const stockStatus: 'in-stock' | 'out-of-stock' =
        body.stockStatus === 'out-of-stock' || stockCount === 0 ? 'out-of-stock' : 'in-stock';

      const product: Product = {
        id,
        slug: body.slug ? String(body.slug) : `${slugBase}-${id.slice(-4)}`,
        title,
        brandId: String(body.brandId || 'brand-nova'),
        categoryId: String(body.categoryId || 'accessories'),
        sellerId: String(body.sellerId || 'seller-nile-direct'),
        price: Math.round(price),
        oldPrice: oldPrice && oldPrice > price ? Math.round(oldPrice) : undefined,
        currency: 'EGP',
        rating: body.rating ? Number(body.rating) : 4.5,
        reviewCount: body.reviewCount ? Number(body.reviewCount) : 1,
        image: String(body.image || '/images/products/charger-gan.svg'),
        gallery: Array.isArray(body.gallery) && body.gallery.length > 0 ? body.gallery : [String(body.image || '/images/products/charger-gan.svg')],
        shortDescription: String(body.shortDescription || title),
        description: String(body.description || body.shortDescription || title),
        features: Array.isArray(body.features) ? body.features : [title],
        specifications: body.specifications && typeof body.specifications === 'object' ? body.specifications : {},
        keywords: Array.isArray(body.keywords) ? body.keywords : title.toLowerCase().split(/\s+/),
        badge: body.badge || undefined,
        stockCount,
        stockStatus,
        deliveryLabel: String(body.deliveryLabel || 'Demo delivery: 1–3 days'),
        isFeatured: Boolean(body.isFeatured),
        createdAt: body.createdAt || new Date().toISOString().slice(0, 10),
      };

      const saved = await store.upsertProduct(product);
      broadcastCatalogRefresh();
      res.status(201).json({ product: saved });
    } catch {
      res.status(500).json({ error: 'Failed to save product.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const productId = String(req.params.id);
    const catalog = await store.getCatalog();
    const existing = catalog.products.find((p) => p.id === productId);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body ?? {};
    const price = body.price !== undefined ? Math.round(Number(body.price)) : existing.price;
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Price must be greater than zero.' });
      return;
    }
    const oldPriceRaw = body.oldPrice !== undefined ? Number(body.oldPrice) : existing.oldPrice;
    const stockCount =
      body.stockCount !== undefined ? Math.max(0, Math.floor(Number(body.stockCount))) : existing.stockCount ?? 15;
    const stockStatus =
      body.stockStatus === 'out-of-stock' || stockCount === 0 ? 'out-of-stock' : 'in-stock';

    const updated: Product = {
      ...existing,
      title: body.title ? String(body.title).trim() : existing.title,
      brandId: body.brandId ? String(body.brandId) : existing.brandId,
      categoryId: body.categoryId ? String(body.categoryId) : existing.categoryId,
      price,
      oldPrice: oldPriceRaw && oldPriceRaw > price ? Math.round(oldPriceRaw) : undefined,
      image: body.image ? String(body.image) : existing.image,
      gallery:
        body.image && body.image !== existing.image
          ? [String(body.image), ...existing.gallery.filter((g) => g !== body.image)]
          : existing.gallery,
      shortDescription: body.shortDescription !== undefined ? String(body.shortDescription) : existing.shortDescription,
      description: body.description !== undefined ? String(body.description) : existing.description,
      badge: body.badge !== undefined ? body.badge || undefined : existing.badge,
      stockCount,
      stockStatus,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
    };

    const saved = await store.upsertProduct(updated);
    broadcastCatalogRefresh();
    res.json({ product: saved });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    await store.deleteProduct(String(req.params.id));
    broadcastCatalogRefresh();
    res.json({ ok: true });
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const name = String(body.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const category: Category = {
      id: body.id ? String(body.id) : slug,
      slug,
      name,
      description: String(body.description || `${name} electronics & gear.`),
      image: String(body.image || '/images/categories/accessories.svg'),
      sortOrder: Number(body.sortOrder ?? 10),
    };
    const saved = await store.upsertCategory(category);
    broadcastCatalogRefresh();
    res.status(201).json({ category: saved });
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const catId = String(req.params.id);
    const catalog = await store.getCatalog();
    const existing = catalog.categories.find((c) => c.id === catId);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const body = req.body ?? {};
    const updated: Category = {
      ...existing,
      name: body.name ? String(body.name).trim() : existing.name,
      description: body.description !== undefined ? String(body.description) : existing.description,
      image: body.image ? String(body.image) : existing.image,
      sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder,
    };
    const saved = await store.upsertCategory(updated);
    broadcastCatalogRefresh();
    res.json({ category: saved });
  });

  server.on('upgrade', (request, socket, head) => {
    try {
      const pathname = new URL(request.url || '/', 'http://localhost').pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
        return;
      }
      if (process.env.NODE_ENV === 'production' || pathname !== '/vite-hmr') {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server, path: '/vite-hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NileCart server listening on http://localhost:${PORT}`);
  });
}

startServer();
