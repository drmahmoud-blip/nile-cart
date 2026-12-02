import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  MapPin,
  Menu,
  PackageCheck,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { STORE_CONFIG } from '../../config/store';
import { useStore } from '../../app/providers/StoreProvider';

export const SiteHeader: React.FC = () => {
  const {
    categories,
    user,
    cartSummary,
    setCartDrawerOpen,
    governorate,
    setGovernorate,
    notifications,
    unreadNotificationCount,
    markNotificationsRead,
    pushPermission,
    requestPushPermission,
  } = useStore();

  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const megaRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileMenuOpen(false);
        setNotifOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <header className="w-full z-40">
      {/* Primary Utility Bar */}
      <div className="bg-[#131F2A] text-white">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
          {/* Desktop / Tablet Primary Row */}
          <div className="flex items-center justify-between gap-3 md:gap-5 h-16">
            {/* Left: Mobile menu + Wordmark + Location */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-1 rounded hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#F7C948]"
              >
                <Menu className="w-6 h-6" />
              </button>

              <Link
                to="/"
                className="font-display font-extrabold text-xl tracking-tight text-white whitespace-nowrap shrink-0 flex items-baseline gap-1 focus-visible:outline-2 focus-visible:outline-[#F7C948] rounded px-1"
              >
                <span>{STORE_CONFIG.name}</span>
                <span className="text-xs font-semibold text-[#F7C948]">.eg</span>
              </Link>

              <div className="hidden xl:flex items-center gap-1.5 pl-2 text-xs text-slate-200">
                <MapPin className="w-4 h-4 text-[#F7C948] shrink-0" aria-hidden="true" />
                <label htmlFor="header-governorate" className="sr-only">
                  Delivery governorate
                </label>
                <select
                  id="header-governorate"
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="bg-transparent text-white font-medium text-xs border border-white/20 rounded px-2 py-1 focus:outline-none focus:border-[#F7C948] cursor-pointer"
                >
                  {STORE_CONFIG.governorates.map((g) => (
                    <option key={g} value={g} className="text-[#17212B]">
                      Deliver to {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Center: Search Field (Desktop) */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="hidden md:flex flex-1 max-w-2xl items-stretch bg-white rounded-md overflow-hidden border-2 border-transparent focus-within:border-[#F7C948]"
            >
              <label htmlFor="desktop-search-input" className="sr-only">
                Search electronics
              </label>
              <input
                id="desktop-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search mobiles, laptops, 4K TVs, audio, gaming..."
                className="flex-1 px-3.5 py-2 text-sm text-[#17212B] placeholder:text-[#565959] focus:outline-none min-w-0"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search query"
                  className="px-2.5 text-[#565959] hover:text-[#17212B]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search products"
                className="px-4 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold flex items-center justify-center transition-colors shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Right: Account, Orders, Notifications, Cart */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#F7C948]/50 text-xs font-semibold text-[#F7C948] hover:bg-white/10 whitespace-nowrap"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              )}

              <Link
                to={user ? '/account' : '/auth'}
                className="hidden sm:flex flex-col px-2 py-1 rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <span className="text-[11px] text-slate-300 leading-tight">
                  {user ? `Hello, ${user.fullName.split(' ')[0] || 'Shopper'}` : 'Hello, Sign in'}
                </span>
                <span className="text-xs font-bold leading-tight">
                  {user ? 'Account & Lists' : 'Account / Register'}
                </span>
              </Link>

              <Link
                to={user ? '/account?tab=orders' : '/auth'}
                className="hidden lg:flex flex-col px-2 py-1 rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <span className="text-[11px] text-slate-300 leading-tight">Track</span>
                <span className="text-xs font-bold leading-tight">Orders</span>
              </Link>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next && unreadNotificationCount > 0) markNotificationsRead();
                  }}
                  aria-label={`Order notifications (${unreadNotificationCount} unread)`}
                  aria-expanded={notifOpen}
                  className="relative p-2 rounded hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#F7C948]"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F7C948] text-[#17212B] text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="region"
                    aria-label="Order update notifications"
                    className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white text-[#17212B] rounded-md shadow-xl border border-[#D5D9D9] z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[#EAEDED] flex items-center justify-between bg-[#F8FAFC]">
                      <span className="text-xs font-bold">Order Push Notifications</span>
                      {pushPermission !== 'granted' && (
                        <button
                          type="button"
                          onClick={requestPushPermission}
                          className="text-xs font-semibold text-[#1676A8] hover:underline"
                        >
                          Enable Browser Push
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EAEDED]">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-xs text-[#565959] text-center">
                          {user
                            ? 'No order updates yet. Live notifications arrive here when orders change status.'
                            : 'Sign in to receive real-time push notifications for your orders.'}
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div key={n.id} className="p-3.5 text-xs space-y-1 hover:bg-slate-50">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#17212B]">{n.title}</span>
                              <span className="text-[11px] text-[#565959] tabular-nums">
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-[#565959] leading-relaxed">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Cart Button */}
              <button
                type="button"
                onClick={() => setCartDrawerOpen(true)}
                aria-label={`Open shopping cart with ${cartSummary.totalUnits} items`}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#F7C948]"
              >
                <div className="relative">
                  <ShoppingCart className="w-6 h-6" aria-hidden="true" />
                  <span
                    data-testid="header-cart-count"
                    className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F7C948] text-[#17212B] text-[11px] font-bold flex items-center justify-center tabular-nums"
                  >
                    {cartSummary.totalUnits}
                  </span>
                </div>
                <span className="hidden sm:inline text-xs font-bold">Cart</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Row */}
          <div className="md:hidden pb-2.5">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="flex items-stretch bg-white rounded-md overflow-hidden"
            >
              <label htmlFor="mobile-search-input" className="sr-only">
                Search electronics
              </label>
              <input
                id="mobile-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search NileCart electronics..."
                className="flex-1 px-3 py-2 text-sm text-[#17212B] placeholder:text-[#565959] focus:outline-none min-w-0"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search query"
                  className="px-2 text-[#565959]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search products"
                className="px-3.5 bg-[#F7C948] text-[#17212B] flex items-center justify-center"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Secondary Department Navigation Row */}
      <nav aria-label="Department navigation" className="bg-[#263746] text-white border-b border-[#131F2A]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-4 h-10">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-1">
            {/* Mega Menu Trigger (Desktop) */}
            <div className="relative hidden lg:block" ref={megaRef}>
              <button
                type="button"
                onClick={() => setMegaOpen((o) => !o)}
                aria-expanded={megaOpen}
                aria-haspopup="true"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold hover:bg-white/10 whitespace-nowrap"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
                <span>All departments</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {megaOpen && (
                <div className="absolute left-0 top-full mt-1 w-[540px] bg-white text-[#17212B] rounded-md shadow-xl border border-[#D5D9D9] p-5 z-50 grid grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      onClick={() => setMegaOpen(false)}
                      className="p-2.5 rounded hover:bg-[#F8FAFC] border border-transparent hover:border-[#D5D9D9] transition-colors"
                    >
                      <div className="text-sm font-bold text-[#17212B]">{cat.name}</div>
                      <div className="text-xs text-[#565959] line-clamp-1 mt-0.5">{cat.description}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="px-2.5 py-1 rounded text-xs font-medium text-slate-100 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 transition-colors"
              >
                {cat.name}
              </Link>
            ))}

            <Link
              to="/search?deals=1"
              className="px-2.5 py-1 rounded text-xs font-semibold text-[#F7C948] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              Featured Deals
            </Link>
          </div>

          <span className="hidden xl:inline text-xs text-slate-300 whitespace-nowrap shrink-0">
            Demo Storefront · EGP Pricing
          </span>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <nav className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto flex flex-col">
            <div className="bg-[#131F2A] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#F7C948]" aria-hidden="true" />
                <span className="font-display font-bold text-sm">
                  {user ? user.fullName || user.email : 'NileCart Account'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-5 flex-1">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#565959] px-2 pb-1">Account &amp; Orders</p>
                <Link
                  to={user ? '/account' : '/auth'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded hover:bg-slate-100 text-sm font-medium"
                >
                  <User className="w-4 h-4 text-[#565959]" />
                  <span>{user ? 'My Account & Favorites' : 'Sign In / Create Account'}</span>
                </Link>
                <Link
                  to={user ? '/account?tab=orders' : '/auth'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded hover:bg-slate-100 text-sm font-medium"
                >
                  <PackageCheck className="w-4 h-4 text-[#565959]" />
                  <span>Order History &amp; Tracking</span>
                </Link>
                <Link
                  to={user?.role === 'admin' ? '/admin' : '/auth?tab=admin'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded hover:bg-slate-100 text-sm font-medium"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#565959]" />
                  <span>Admin Console</span>
                </Link>
              </div>

              <div className="border-t border-[#EAEDED] pt-4 space-y-1">
                <p className="text-xs font-bold text-[#565959] px-2 pb-1">Departments</p>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded hover:bg-slate-100 text-sm text-[#17212B]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
