import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, Heart, LogOut, MailCheck, Package, Settings, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { ORDER_STATUS_LABELS, ORDER_STATUS_STEPS, STORE_CONFIG } from '../config/store';
import { apiRequest } from '../lib/apiClient';
import { formatEGP } from '../lib/currency';
import type { Order } from '../types/commerce';
import { ProductCard } from '../components/product/ProductCard';

type AccountTab = 'orders' | 'favorites' | 'profile';

export const AccountPage: React.FC = () => {
  const {
    user,
    authToken,
    logout,
    updateProfile,
    favorites,
    products,
    pushPermission,
    requestPushPermission,
    subscribeRealtime,
  } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get('tab') as AccountTab) || 'orders';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [governorate, setGovernorate] = useState(user?.governorate || STORE_CONFIG.governorates[0]);
  const [address, setAddress] = useState(user?.address || '');
  const [pushEnabled, setPushEnabled] = useState(user?.pushEnabled ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setGovernorate(user.governorate || STORE_CONFIG.governorates[0]);
      setAddress(user.address);
      setPushEnabled(user.pushEnabled);
    }
  }, [user]);

  useEffect(() => {
    if (!authToken) {
      setLoadingOrders(false);
      return;
    }
    apiRequest<{ orders: Order[] }>('/api/account/orders', { token: authToken })
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [authToken]);

  useEffect(() => {
    return subscribeRealtime((evt) => {
      if (evt.type === 'order:updated' && evt.order) {
        const updated = evt.order as Order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      }
      if (evt.type === 'order:created' && evt.order) {
        const created = evt.order as Order;
        if (created.userId === user?.id) {
          setOrders((prev) => (prev.some((o) => o.id === created.id) ? prev : [created, ...prev]));
        }
      }
    });
  }, [subscribeRealtime, user?.id]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">Sign In Required</h1>
        <p className="text-sm text-[#565959]">
          Sign in to view your order history, saved favorites, push notifications, and profile settings.
        </p>
        <Link
          to="/auth"
          className="inline-block px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, phone, governorate, address, pushEnabled });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Account Header */}
      <div className="bg-white border border-[#D5D9D9] rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#17212B]">
            {user.fullName || user.email}
          </h1>
          <p className="text-xs text-[#565959] mt-0.5">
            {user.email} · {user.role === 'admin' ? 'Store Administrator' : 'Customer Account'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.emailVerified2fa ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 border border-[#067D62] text-[#067D62] text-xs font-semibold rounded-md">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email 2FA Verified</span>
            </span>
          ) : (
            <Link
              to={`/verify-2fa?email=${encodeURIComponent(user.email)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D5D9D9] hover:bg-slate-50 text-[#17212B] text-xs font-semibold rounded-md"
            >
              <MailCheck className="w-3.5 h-3.5 text-[#007185]" aria-hidden="true" />
              <span>Verify Email (2FA)</span>
            </Link>
          )}
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] text-xs font-semibold rounded-md"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Continue Shopping</span>
          </Link>
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#131F2A] text-white text-xs font-semibold rounded-md"
            >
              Open Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D5D9D9] hover:bg-slate-50 text-xs font-semibold rounded-md"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white border border-[#D5D9D9] rounded-md w-fit">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'orders' })}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded transition-colors ${
            tab === 'orders' ? 'bg-[#131F2A] text-white' : 'text-[#565959] hover:text-[#17212B]'
          }`}
        >
          <Package className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Order History ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'favorites' })}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded transition-colors ${
            tab === 'favorites' ? 'bg-[#131F2A] text-white' : 'text-[#565959] hover:text-[#17212B]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Saved Favorites ({favoriteProducts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'profile' })}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded transition-colors ${
            tab === 'profile' ? 'bg-[#131F2A] text-white' : 'text-[#565959] hover:text-[#17212B]'
          }`}
        >
          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Profile &amp; Notifications</span>
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="bg-white border border-[#D5D9D9] rounded-md p-8 text-sm text-[#565959]">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-md p-10 text-center space-y-3">
              <Package className="w-10 h-10 mx-auto text-slate-300" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg">No orders placed yet</h2>
              <p className="text-sm text-[#565959]">
                Your placed orders and live shipping status updates will appear here.
              </p>
              <Link
                to="/search"
                className="inline-block px-5 py-2.5 bg-[#F7C948] text-[#17212B] font-semibold text-xs rounded-md"
              >
                Shop Electronics
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const stepIdx = ORDER_STATUS_STEPS.findIndex((s) => s.key === order.status);
              return (
                <div key={order.id} className="bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEDED] pb-3">
                    <div>
                      <div className="font-display font-bold text-base text-[#17212B]">
                        Order {order.id}
                      </div>
                      <div className="text-xs text-[#565959] mt-0.5">
                        Tracking <span className="font-mono">{order.trackingCode}</span> · Placed{' '}
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-[#B12704] tabular-nums">
                        {formatEGP(order.total)}
                      </div>
                      <div className="text-xs font-semibold text-[#067D62]">
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </div>
                    </div>
                  </div>

                  {/* Shipping Progress Bar */}
                  {order.status !== 'cancelled' && (
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                      {ORDER_STATUS_STEPS.map((step, idx) => {
                        const reached = stepIdx >= idx;
                        return (
                          <div key={step.key} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                reached ? 'bg-[#067D62]' : 'bg-slate-200'
                              }`}
                            />
                            <div
                              className={`text-[11px] font-medium ${
                                reached ? 'text-[#17212B]' : 'text-[#565959]'
                              }`}
                            >
                              {step.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.statusNote && (
                    <p className="text-xs text-[#565959] bg-[#F8FAFC] px-3 py-2 rounded border border-[#EAEDED]">
                      Latest update: {order.statusNote}
                    </p>
                  )}

                  <div className="divide-y divide-[#EAEDED]">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#17212B]">
                          {item.title} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                        </span>
                        <span className="font-semibold tabular-nums">{formatEGP(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'favorites' && (
        <div>
          {favoriteProducts.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-md p-10 text-center space-y-3">
              <Heart className="w-10 h-10 mx-auto text-slate-300" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg">No saved favorites yet</h2>
              <p className="text-sm text-[#565959]">
                Click the heart icon on any product card to save it for later.
              </p>
              <Link
                to="/search"
                className="inline-block px-5 py-2.5 bg-[#F7C948] text-[#17212B] font-semibold text-xs rounded-md"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {favoriteProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="bg-white border border-[#D5D9D9] rounded-md p-6 max-w-2xl space-y-6">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#17212B]">Profile &amp; Delivery Defaults</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="prof-gov" className="block text-xs font-semibold mb-1">
                  Default Governorate
                </label>
                <select
                  id="prof-gov"
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md bg-white"
                >
                  {STORE_CONFIG.governorates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-addr" className="block text-xs font-semibold mb-1">
                  Default Street Address
                </label>
                <input
                  id="prof-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                />
              </div>
            </div>

            <div className="border-t border-[#EAEDED] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#17212B]">Order Push Notifications</div>
                  <div className="text-xs text-[#565959]">
                    Receive instant alerts when your order is confirmed, shipped, or out for delivery.
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable order push notifications"
                  checked={pushEnabled}
                  onChange={(e) => setPushEnabled(e.target.checked)}
                  className="w-4 h-4"
                />
              </div>

              <div className="flex items-center justify-between gap-4 bg-[#F8FAFC] p-3 rounded border border-[#EAEDED]">
                <div className="flex items-center gap-2 text-xs text-[#565959]">
                  <Bell className="w-4 h-4 text-[#1676A8]" aria-hidden="true" />
                  <span>
                    Browser notification permission:{' '}
                    <strong className="text-[#17212B]">{pushPermission}</strong>
                  </span>
                </div>
                {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={requestPushPermission}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#D5D9D9] hover:bg-slate-50 rounded"
                  >
                    Allow Browser Push
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-bold text-sm rounded-md"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
