import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Box,
  FolderTree,
  ImagePlus,
  PackageCheck,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { ORDER_STATUS_LABELS } from '../config/store';
import { apiRequest, readFileAsDataUrl } from '../lib/apiClient';
import { formatEGP } from '../lib/currency';
import type { AdminAnalytics, Category, Order, OrderStatus, Product } from '../types/commerce';
import { StoreImage } from '../components/ui/StoreImage';

type AdminTab = 'analytics' | 'orders' | 'products' | 'categories';

export const AdminPage: React.FC = () => {
  const {
    user,
    authToken,
    categories,
    brands,
    products,
    refreshCatalog,
    showToast,
    subscribeRealtime,
    supabaseConnected,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [productQuery, setProductQuery] = useState('');

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState('mobiles');
  const [pBrand, setPBrand] = useState('brand-nova');
  const [pPrice, setPPrice] = useState('9999');
  const [pOldPrice, setPOldPrice] = useState('');
  const [pStockCount, setPStockCount] = useState('15');
  const [pStockStatus, setPStockStatus] = useState<'in-stock' | 'out-of-stock'>('in-stock');
  const [pBadge, setPBadge] = useState<string>('');
  const [pFeatured, setPFeatured] = useState(false);
  const [pDesc, setPDesc] = useState('');
  const [pImage, setPImage] = useState('/images/products/phone-flagship.svg');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category editor state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cSort, setCSort] = useState('1');
  const [cImage, setCImage] = useState('/images/categories/accessories.svg');
  const [savingCat, setSavingCat] = useState(false);

  // Order inline status edits
  const [statusDrafts, setStatusDrafts] = useState<Record<string, { status: OrderStatus; note: string }>>({});

  const loadAdminData = useCallback(async () => {
    if (!authToken || user?.role !== 'admin') return;
    try {
      const [anaRes, ordRes] = await Promise.all([
        apiRequest<AdminAnalytics>('/api/admin/analytics', { token: authToken }),
        apiRequest<{ orders: Order[] }>('/api/admin/orders', { token: authToken }),
      ]);
      setAnalytics(anaRes);
      setOrders(ordRes.orders);
    } catch {
      // ignore
    }
  }, [authToken, user?.role]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // Real-time WebSocket updates for analytics, orders, and presence
  useEffect(() => {
    if (user?.role !== 'admin') return;
    return subscribeRealtime((evt) => {
      if (evt.type === 'presence:update' && typeof evt.activeUsersNow === 'number') {
        setAnalytics((prev) =>
          prev ? { ...prev, activeUsersNow: Math.max(1, evt.activeUsersNow as number) } : prev
        );
      }
      if (evt.type === 'order:created' || evt.type === 'order:updated') {
        loadAdminData();
      }
    });
  }, [loadAdminData, subscribeRealtime, user?.role]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">Administrator Access Required</h1>
        <p className="text-sm text-[#565959]">
          Sign in with an administrator account or complete first-run admin setup to manage sales analytics, orders, products, categories, and device images.
        </p>
        <Link
          to="/auth?tab=admin"
          className="inline-block px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
        >
          Go to Admin Sign In / Setup
        </Link>
      </div>
    );
  }

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPTitle(p.title);
    setPCategory(p.categoryId);
    setPBrand(p.brandId);
    setPPrice(String(p.price));
    setPOldPrice(p.oldPrice ? String(p.oldPrice) : '');
    setPStockCount(String(p.stockCount ?? 15));
    setPStockStatus(p.stockStatus);
    setPBadge(p.badge || '');
    setPFeatured(Boolean(p.isFeatured));
    setPDesc(p.shortDescription);
    setPImage(p.image);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setPTitle('');
    setPCategory(categories[0]?.id || 'mobiles');
    setPBrand(brands[0]?.id || 'brand-nova');
    setPPrice('');
    setPOldPrice('');
    setPStockCount('15');
    setPStockStatus('in-stock');
    setPBadge('');
    setPFeatured(false);
    setPDesc('');
    setPImage('/images/products/phone-flagship.svg');
  };

  const handleDeviceImageUpload = async (
    file: File | undefined,
    onSuccess: (url: string) => void
  ) => {
    if (!file || !authToken) return;
    setUploadingImage(true);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        token: authToken,
        body: {
          filename: file.name,
          mimeType: file.type || 'image/png',
          dataBase64,
        },
      });
      onSuccess(res.url);
      showToast('Device image uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingProduct(true);
    try {
      const payload = {
        title: pTitle,
        categoryId: pCategory,
        brandId: pBrand,
        price: Number(pPrice),
        oldPrice: pOldPrice ? Number(pOldPrice) : undefined,
        stockCount: Number(pStockCount),
        stockStatus: pStockStatus,
        badge: pBadge || undefined,
        isFeatured: pFeatured,
        shortDescription: pDesc,
        description: pDesc,
        image: pImage,
      };
      if (editingProductId) {
        await apiRequest(`/api/admin/products/${editingProductId}`, {
          method: 'PUT',
          token: authToken,
          body: payload,
        });
        showToast('Product updated and published to storefront.');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          token: authToken,
          body: payload,
        });
        showToast('New product added to storefront.');
      }
      resetProductForm();
      await Promise.all([refreshCatalog(), loadAdminData()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/products/${id}`, {
        method: 'DELETE',
        token: authToken,
      });
      showToast('Product deleted.');
      await Promise.all([refreshCatalog(), loadAdminData()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete product.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingCat(true);
    try {
      const payload = {
        name: cName,
        description: cDesc,
        sortOrder: Number(cSort) || 1,
        image: cImage,
      };
      if (editingCatId) {
        await apiRequest(`/api/admin/categories/${editingCatId}`, {
          method: 'PUT',
          token: authToken,
          body: payload,
        });
        showToast('Category updated.');
      } else {
        await apiRequest('/api/admin/categories', {
          method: 'POST',
          token: authToken,
          body: payload,
        });
        showToast('Category created.');
      }
      setEditingCatId(null);
      setCName('');
      setCDesc('');
      setCSort('8');
      setCImage('/images/categories/accessories.svg');
      await refreshCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string) => {
    if (!authToken) return;
    const draft = statusDrafts[orderId];
    const current = orders.find((o) => o.id === orderId);
    const nextStatus = draft?.status ?? current?.status ?? 'confirmed';
    const nextNote = draft?.note ?? current?.statusNote ?? '';

    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        token: authToken,
        body: { status: nextStatus, statusNote: nextNote },
      });
      showToast(`Order ${orderId} updated & notification sent.`);
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const visibleOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

  const visibleProducts = products.filter((p) =>
    p.title.toLowerCase().includes(productQuery.trim().toLowerCase())
  );

  const maxCatRevenue = Math.max(
    1,
    ...(analytics?.revenueByCategory.map((c) => c.revenue) ?? [1])
  );
  const maxDailyRev = Math.max(1, ...(analytics?.dailySales.map((d) => d.revenue) ?? [1]));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#D5D9D9] rounded-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#17212B]">
            NileCart Store Operations &amp; Analytics
          </h1>
          <p className="text-xs text-[#565959] mt-0.5">
            {supabaseConnected
              ? 'Live Supabase Postgres & Storage Backend'
              : 'Live Server Store & WebSocket Push Engine'}{' '}
            · Signed in as {user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#F8FAFC] p-1 border border-[#D5D9D9] rounded-md">
          {[
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
            { id: 'products', label: `Products (${products.length})`, icon: Box },
            { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as AdminTab)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                tab === id ? 'bg-[#131F2A] text-white' : 'text-[#565959] hover:text-[#17212B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ANALYTICS TAB */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D5D9D9] rounded-md p-4 space-y-1">
              <div className="text-xs font-medium text-[#565959]">Gross Merchandise Sales</div>
              <div
                data-testid="admin-kpi-revenue"
                className="text-2xl font-extrabold text-[#17212B] tabular-nums"
              >
                {formatEGP(analytics.totalRevenue)}
              </div>
              <div className="text-xs text-[#067D62] tabular-nums">
                Across {analytics.totalOrders} orders
              </div>
            </div>

            <div className="bg-white border border-[#D5D9D9] rounded-md p-4 space-y-1">
              <div className="text-xs font-medium text-[#565959]">Active Users Online</div>
              <div className="flex items-baseline gap-2">
                <span
                  data-testid="admin-kpi-active-users"
                  className="text-2xl font-extrabold text-[#17212B] tabular-nums"
                >
                  {analytics.activeUsersNow}
                </span>
                <span className="text-xs text-[#565959] tabular-nums">
                  / {analytics.registeredUsers} registered
                </span>
              </div>
              <div className="text-xs text-[#1676A8] inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Real-time WebSocket presence</span>
              </div>
            </div>

            <div className="bg-white border border-[#D5D9D9] rounded-md p-4 space-y-1">
              <div className="text-xs font-medium text-[#565959]">Inventory Health</div>
              <div className="text-2xl font-extrabold text-[#17212B] tabular-nums">
                {analytics.inStockCount} in stock
              </div>
              <div className="text-xs text-[#565959] tabular-nums">
                {analytics.lowStockCount} low stock · {analytics.outOfStockCount} out of stock
              </div>
            </div>

            <div className="bg-white border border-[#D5D9D9] rounded-md p-4 space-y-1">
              <div className="text-xs font-medium text-[#565959]">Pending Fulfillment</div>
              <div className="text-2xl font-extrabold text-[#B12704] tabular-nums">
                {analytics.ordersByStatus.pending +
                  analytics.ordersByStatus.confirmed +
                  analytics.ordersByStatus.processing}
              </div>
              <div className="text-xs text-[#565959] tabular-nums">
                {analytics.ordersByStatus.shipped + analytics.ordersByStatus.out_for_delivery} in transit ·{' '}
                {analytics.ordersByStatus.delivered} delivered
              </div>
            </div>
          </div>

          {/* Visual Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 7-Day Sales Revenue Chart */}
            <section className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#17212B]">
                  7-Day Sales Revenue (EGP)
                </h2>
                <span className="text-xs text-[#565959]">Real-time order ledger</span>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-48 pt-4 border-b border-[#EAEDED] pb-2">
                {analytics.dailySales.map((day) => {
                  const pct = Math.max(6, Math.round((day.revenue / maxDailyRev) * 100));
                  return (
                    <div key={day.date} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="text-[11px] font-medium text-[#565959] tabular-nums">
                        {day.orders > 0 ? `${day.orders} ord` : ''}
                      </span>
                      <div className="w-full max-w-[44px] bg-[#F1F5F9] rounded-t flex items-end h-32">
                        <div
                          className="w-full bg-[#1676A8] rounded-t transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${day.date}: ${formatEGP(day.revenue)}`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-[#565959]">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Revenue by Category Breakdown */}
            <section className="lg:col-span-5 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-[#17212B]">
                Sales by Department
              </h2>
              <div className="space-y-3">
                {analytics.revenueByCategory.map((cat) => {
                  const pct = Math.round((cat.revenue / maxCatRevenue) * 100);
                  return (
                    <div key={cat.categoryId} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#17212B]">
                          {cat.categoryName} ({cat.units} units)
                        </span>
                        <span className="font-mono text-[#565959] tabular-nums">
                          {formatEGP(cat.revenue)}
                        </span>
                      </div>
                      <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#F7C948] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-[#17212B]">
              Order Tracking &amp; Shipping Status
            </h2>
            <div className="flex items-center gap-2">
              <label htmlFor="admin-order-filter" className="text-xs text-[#565959]">
                Filter status
              </label>
              <select
                id="admin-order-filter"
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#D5D9D9] rounded bg-white"
              >
                <option value="all">All Orders</option>
                {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-[#EAEDED]">
            {visibleOrders.map((order) => {
              const draft = statusDrafts[order.id] ?? {
                status: order.status,
                note: order.statusNote,
              };
              return (
                <div key={order.id} className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-4 space-y-1">
                    <div className="font-display font-bold text-sm text-[#17212B]">
                      {order.id} · <span className="text-[#B12704] tabular-nums">{formatEGP(order.total)}</span>
                    </div>
                    <div className="text-xs text-[#565959]">
                      {order.customerName} ({order.customerPhone}) · {order.governorate}
                    </div>
                    <div className="text-xs text-[#565959]">
                      Tracking <span className="font-mono">{order.trackingCode}</span> · {order.items.length} item(s)
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <label htmlFor={`status-${order.id}`} className="sr-only">
                      Shipping status for {order.id}
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={draft.status}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, status: e.target.value as OrderStatus },
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded bg-white font-medium"
                    >
                      {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-3">
                    <label htmlFor={`note-${order.id}`} className="sr-only">
                      Shipping note for {order.id}
                    </label>
                    <input
                      id={`note-${order.id}`}
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, note: e.target.value },
                        }))
                      }
                      placeholder="Delivery update note..."
                      className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded"
                    />
                  </div>

                  <div className="lg:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(order.id)}
                      className="w-full lg:w-auto px-3.5 py-2 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] text-xs font-bold rounded whitespace-nowrap"
                    >
                      Update &amp; Notify
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Product Editor Form */}
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EAEDED] pb-3">
              <h2 className="font-display font-bold text-base text-[#17212B]">
                {editingProductId ? 'Edit Product' : 'Add New Product'}
              </h2>
              {editingProductId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs font-semibold text-[#1676A8] hover:underline"
                >
                  + Create New Instead
                </button>
              )}
            </div>

            <div>
              <label htmlFor="adm-p-title" className="block text-xs font-semibold mb-1">
                Product Title *
              </label>
              <input
                id="adm-p-title"
                type="text"
                required
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="e.g. Nova Pro 15 Laptop, 16GB RAM"
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adm-p-cat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <select
                  id="adm-p-cat"
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded-md bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-p-brand" className="block text-xs font-semibold mb-1">
                  Brand
                </label>
                <select
                  id="adm-p-brand"
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded-md bg-white"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-p-price" className="block text-xs font-semibold mb-1">
                  Price (EGP) *
                </label>
                <input
                  id="adm-p-price"
                  type="number"
                  min={1}
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="adm-p-oldprice" className="block text-xs font-semibold mb-1">
                  Old Price (Optional)
                </label>
                <input
                  id="adm-p-oldprice"
                  type="number"
                  min={0}
                  value={pOldPrice}
                  onChange={(e) => setPOldPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="adm-p-stock" className="block text-xs font-semibold mb-1">
                  Stock Count
                </label>
                <input
                  id="adm-p-stock"
                  type="number"
                  min={0}
                  value={pStockCount}
                  onChange={(e) => setPStockCount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="adm-p-status" className="block text-xs font-semibold mb-1">
                  Availability
                </label>
                <select
                  id="adm-p-status"
                  value={pStockStatus}
                  onChange={(e) =>
                    setPStockStatus(e.target.value === 'out-of-stock' ? 'out-of-stock' : 'in-stock')
                  }
                  className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded-md bg-white"
                >
                  <option value="in-stock">In Stock</option>
                  <option value="out-of-stock">Out of Stock</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="adm-p-badge" className="block text-xs font-semibold mb-1">
                  Tag
                </label>
                <select
                  id="adm-p-badge"
                  value={pBadge}
                  onChange={(e) => setPBadge(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#D5D9D9] rounded-md bg-white"
                >
                  <option value="">None</option>
                  <option value="deal">Deal</option>
                  <option value="bestseller">Bestseller</option>
                  <option value="new">New arrival</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

            <div>
              <label htmlFor="adm-p-desc" className="block text-xs font-semibold mb-1">
                Short Description
              </label>
              <textarea
                id="adm-p-desc"
                rows={2}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>

            {/* Device Image Upload */}
            <div className="border border-[#D5D9D9] rounded-md p-3 bg-[#F8FAFC] space-y-2.5">
              <div className="text-xs font-semibold text-[#17212B]">Product Image (Choose from Device)</div>
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 bg-white border border-[#D5D9D9] rounded p-1 shrink-0">
                  <StoreImage src={pImage} alt="Product preview" className="w-full h-full" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5D9D9] hover:bg-slate-50 rounded text-xs font-semibold cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-[#1676A8]" aria-hidden="true" />
                    <span>{uploadingImage ? 'Uploading...' : 'Choose File from Device'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      onChange={(e) => handleDeviceImageUpload(e.target.files?.[0], setPImage)}
                    />
                  </label>
                  <p className="text-[11px] text-[#565959] truncate">{pImage}</p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProduct || uploadingImage}
              className="w-full py-2.5 px-4 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-bold text-sm rounded-md flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingProduct
                  ? 'Saving...'
                  : editingProductId
                    ? 'Save Product Changes'
                    : 'Publish New Product'}
              </span>
            </button>
          </form>

          {/* Product Inventory List */}
          <div className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-[#17212B]">
                Catalog Inventory ({visibleProducts.length})
              </h2>
              <input
                type="search"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Filter products..."
                aria-label="Filter catalog products"
                className="px-3 py-1.5 text-xs border border-[#D5D9D9] rounded-md w-full sm:w-56"
              />
            </div>

            <div className="divide-y divide-[#EAEDED] max-h-[680px] overflow-y-auto">
              {visibleProducts.map((p) => {
                const cat = categories.find((c) => c.id === p.categoryId);
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 bg-[#F8FAFC] border border-[#EAEDED] rounded p-1 shrink-0">
                        <StoreImage src={p.image} alt={p.title} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#17212B] truncate">{p.title}</div>
                        <div className="text-xs text-[#565959] tabular-nums">
                          {cat?.name} · <strong className="text-[#B12704]">{formatEGP(p.price)}</strong> · Stock:{' '}
                          {p.stockCount ?? 15} ({p.stockStatus})
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="px-2.5 py-1.5 text-xs font-semibold border border-[#D5D9D9] rounded hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        aria-label={`Delete ${p.title}`}
                        className="p-1.5 text-[#565959] hover:text-[#B12704]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EAEDED] pb-3">
              <h2 className="font-display font-bold text-base text-[#17212B]">
                {editingCatId ? 'Edit Department' : 'Create Department'}
              </h2>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCName('');
                    setCDesc('');
                  }}
                  className="text-xs font-semibold text-[#1676A8] hover:underline"
                >
                  New Category
                </button>
              )}
            </div>

            <div>
              <label htmlFor="adm-c-name" className="block text-xs font-semibold mb-1">
                Category Name *
              </label>
              <input
                id="adm-c-name"
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="e.g. Tablets & E-Readers"
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="adm-c-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <textarea
                id="adm-c-desc"
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="adm-c-sort" className="block text-xs font-semibold mb-1">
                Sort Order
              </label>
              <input
                id="adm-c-sort"
                type="number"
                value={cSort}
                onChange={(e) => setCSort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md tabular-nums"
              />
            </div>

            <div className="border border-[#D5D9D9] rounded-md p-3 bg-[#F8FAFC] space-y-2">
              <div className="text-xs font-semibold text-[#17212B]">Category Image (Choose from Device)</div>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-white border border-[#D5D9D9] rounded p-1 shrink-0">
                  <StoreImage src={cImage} alt="Category preview" className="w-full h-full" />
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5D9D9] hover:bg-slate-50 rounded text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-[#1676A8]" aria-hidden="true" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="sr-only"
                    onChange={(e) => handleDeviceImageUpload(e.target.files?.[0], setCImage)}
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingCat || uploadingImage}
              className="w-full py-2.5 px-4 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-bold text-sm rounded-md"
            >
              {savingCat ? 'Saving...' : editingCatId ? 'Save Category' : 'Add Category'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-[#17212B]">Store Departments</h2>
            <div className="divide-y divide-[#EAEDED]">
              {categories.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 bg-[#F8FAFC] border border-[#EAEDED] rounded p-1 shrink-0">
                      <StoreImage src={c.image} alt={c.name} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#17212B]">{c.name}</div>
                      <div className="text-xs text-[#565959] truncate">{c.description}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(c.id);
                      setCName(c.name);
                      setCDesc(c.description);
                      setCSort(String(c.sortOrder));
                      setCImage(c.image);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold border border-[#D5D9D9] rounded hover:bg-slate-50 shrink-0"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
