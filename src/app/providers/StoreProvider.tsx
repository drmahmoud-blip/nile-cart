import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BRANDS, CATEGORIES, PRODUCTS, SELLERS } from '../../data/fixtures/catalog';
import { STORE_CONFIG } from '../../config/store';
import {
  calculateCartSummary,
  MAX_QTY_PER_LINE,
  sanitizeCartItems,
  type CartSummary,
} from '../../lib/cartCalculations';
import { apiRequest } from '../../lib/apiClient';
import type {
  AppNotification,
  Brand,
  Category,
  CartItem,
  Order,
  Product,
  Seller,
  UserProfile,
} from '../../types/commerce';
import { ToastBanner, type ToastMessage } from '../../components/ui/ToastBanner';

const CART_STORAGE_KEY = 'nilecart_cart_v1';
const GOV_STORAGE_KEY = 'nilecart_governorate_v1';

type RealtimeListener = (event: { type: string; [key: string]: unknown }) => void;

type StoreContextValue = {
  categories: Category[];
  brands: Brand[];
  sellers: Seller[];
  products: Product[];
  catalogLoaded: boolean;
  supabaseConnected: boolean;
  refreshCatalog: () => Promise<void>;

  user: UserProfile | null;
  authToken: string | null;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (params: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
  }) => Promise<UserProfile>;
  claimAdmin: (params: {
    email: string;
    password: string;
    fullName: string;
    passcode?: string;
  }) => Promise<UserProfile>;
  logout: () => void;
  setVerifiedUser: (updatedUser: UserProfile) => void;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'governorate' | 'address' | 'pushEnabled'>>
  ) => Promise<UserProfile>;

  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;

  notifications: AppNotification[];
  unreadNotificationCount: number;
  markNotificationsRead: () => Promise<void>;
  pushPermission: NotificationPermission | 'unsupported';
  requestPushPermission: () => Promise<void>;

  cartItems: CartItem[];
  cartSummary: CartSummary;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, variantId?: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  clearCart: () => void;

  governorate: string;
  setGovernorate: (gov: string) => void;

  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  subscribeRealtime: (listener: RealtimeListener) => () => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(BRANDS);
  const [sellers, setSellers] = useState<Seller[]>(SELLERS);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [supabaseConnected, setSupabaseConnected] = useState(false);

  // Session Bearer token kept strictly in JS memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return sanitizeCartItems(parsed, PRODUCTS).items;
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [governorate, setGovernorateState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(GOV_STORAGE_KEY);
      return saved && STORE_CONFIG.governorates.includes(saved)
        ? saved
        : STORE_CONFIG.governorates[0];
    } catch {
      return STORE_CONFIG.governorates[0];
    }
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);
  const listenersRef = useRef<Set<RealtimeListener>>(new Set());
  const wsRef = useRef<WebSocket | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: String(Date.now()), message, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const setGovernorate = useCallback((gov: string) => {
    setGovernorateState(gov);
    try {
      localStorage.setItem(GOV_STORAGE_KEY, gov);
    } catch {
      // ignore
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await apiRequest<{
        categories: Category[];
        brands: Brand[];
        sellers: Seller[];
        products: Product[];
      }>('/api/catalog');
      setCategories(data.categories);
      setBrands(data.brands);
      setSellers(data.sellers);
      setProducts(data.products);
      setCatalogLoaded(true);

      setCartItems((prev) => {
        const { items, removedStaleCount } = sanitizeCartItems(prev, data.products);
        if (removedStaleCount > 0) {
          showToast('Updated cart: unavailable items were removed.', 'info');
        }
        return items;
      });
    } catch {
      setCatalogLoaded(true);
    }
  }, [showToast]);

  useEffect(() => {
    refreshCatalog();
    apiRequest<{ supabaseConnected: boolean }>('/api/config')
      .then((cfg) => setSupabaseConnected(Boolean(cfg.supabaseConnected)))
      .catch(() => {});
  }, [refreshCatalog]);

  // Persist cart safely to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems]);

  // Load user favorites & notifications when authenticated
  const loadAccountData = useCallback(async (token: string) => {
    try {
      const [favRes, notifRes] = await Promise.all([
        apiRequest<{ favorites: string[] }>('/api/account/favorites', { token }),
        apiRequest<{ notifications: AppNotification[] }>('/api/account/notifications', { token }),
      ]);
      setFavorites(favRes.favorites);
      setNotifications(notifRes.notifications);
    } catch {
      // ignore
    }
  }, []);

  const authTokenRef = useRef<string | null>(authToken);
  authTokenRef.current = authToken;
  const pushEnabledRef = useRef<boolean>(user?.pushEnabled !== false);
  pushEnabledRef.current = user?.pushEnabled !== false;

  // Real-time WebSocket connection for order updates, catalog sync & active user presence
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let closedByUnmount = false;
    let reconnectTimer: number | null = null;

    function connect() {
      if (closedByUnmount) return;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByUnmount) {
          ws.close();
          return;
        }
        if (authTokenRef.current) {
          ws.send(JSON.stringify({ type: 'auth', token: authTokenRef.current }));
        }
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg?.type === 'catalog:updated') {
            refreshCatalog();
          }
          if (msg?.type === 'notification:new' && msg.notification) {
            const incoming = msg.notification as AppNotification;
            setNotifications((prev) =>
              prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
            );
            showToast(incoming.title, 'info');
            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted' &&
              pushEnabledRef.current
            ) {
              try {
                new Notification(incoming.title, { body: incoming.message });
              } catch {
                // ignore blocked browser notification
              }
            }
          }
          for (const listener of listenersRef.current) {
            listener(msg);
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        // Reconnect is handled in onclose
      };

      ws.onclose = () => {
        if (!closedByUnmount) {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      };
    }

    connect();

    return () => {
      closedByUnmount = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      const current = wsRef.current;
      if (current && (current.readyState === WebSocket.OPEN || current.readyState === WebSocket.CONNECTING)) {
        current.close();
      }
      wsRef.current = null;
    };
  }, [refreshCatalog, showToast]);

  useEffect(() => {
    if (authToken && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'auth', token: authToken }));
    }
  }, [authToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setAuthToken(res.token);
      setUser(res.user);
      if (res.user.governorate) setGovernorate(res.user.governorate);
      await loadAccountData(res.token);
      showToast(`Welcome back, ${res.user.fullName || res.user.email}`);
      return res.user;
    },
    [loadAccountData, setGovernorate, showToast]
  );

  const register = useCallback(
    async (params: { email: string; password: string; fullName: string; phone: string }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: params,
      });
      setAuthToken(res.token);
      setUser(res.user);
      await loadAccountData(res.token);
      showToast('Account created and signed in.');
      return res.user;
    },
    [loadAccountData, showToast]
  );

  const claimAdmin = useCallback(
    async (params: { email: string; password: string; fullName: string; passcode?: string }) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/claim-admin', {
        method: 'POST',
        body: params,
      });
      setAuthToken(res.token);
      setUser(res.user);
      await loadAccountData(res.token);
      showToast('Administrator account activated.');
      return res.user;
    },
    [loadAccountData, showToast]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setFavorites([]);
    setNotifications([]);
    showToast('Signed out.', 'info');
  }, [showToast]);

  const setVerifiedUser = useCallback((updatedUser: UserProfile) => {
    setUser(updatedUser);
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'governorate' | 'address' | 'pushEnabled'>>
    ) => {
      if (!authToken) throw new Error('Please sign in first.');
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PUT',
        token: authToken,
        body: patch,
      });
      setUser(res.user);
      if (res.user.governorate) setGovernorate(res.user.governorate);
      showToast('Profile settings saved.');
      return res.user;
    },
    [authToken, setGovernorate, showToast]
  );

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!authToken) {
        setFavorites((prev) => {
          const exists = prev.includes(productId);
          showToast(
            exists
              ? 'Removed from saved list (sign in to sync across devices).'
              : 'Saved to favorites (sign in to sync across devices).',
            'info'
          );
          return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        });
        return;
      }
      const res = await apiRequest<{ favorites: string[]; added: boolean }>(
        '/api/account/favorites/toggle',
        {
          method: 'POST',
          token: authToken,
          body: { productId },
        }
      );
      setFavorites(res.favorites);
      showToast(res.added ? 'Saved to favorites.' : 'Removed from favorites.', 'info');
    },
    [authToken, showToast]
  );

  const markNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (authToken) {
      await apiRequest('/api/account/notifications/read', {
        method: 'POST',
        token: authToken,
      }).catch(() => {});
    }
  }, [authToken]);

  const requestPushPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushPermission('unsupported');
      showToast('Browser push notifications are not supported here; in-app live alerts remain active.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
    if (perm === 'granted') {
      showToast('Desktop push notifications enabled for order updates.');
      if (authToken) {
        await updateProfile({ pushEnabled: true }).catch(() => {});
      }
    } else {
      showToast('Push permission declined; live in-app order alerts remain active.', 'info');
    }
  }, [authToken, showToast, updateProfile]);

  const addToCart = useCallback(
    (productId: string, variantId?: string, quantity = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stockStatus === 'out-of-stock') {
        showToast('This item is currently out of stock.', 'error');
        return;
      }
      const resolvedVariant = product.variants?.length
        ? product.variants.find((v) => v.id === variantId) || product.variants[0]
        : undefined;
      if (resolvedVariant && resolvedVariant.stockStatus === 'out-of-stock') {
        showToast('Selected variant is out of stock.', 'error');
        return;
      }
      const targetVariantId = resolvedVariant?.id;
      const safeQty = Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(quantity)));

      setCartItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === productId && item.variantId === targetVariantId
        );
        if (idx === -1) {
          return [...prev, { productId, variantId: targetVariantId, quantity: safeQty }];
        }
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(MAX_QTY_PER_LINE, next[idx].quantity + safeQty),
        };
        return next;
      });
      showToast(`Added "${product.title}" to cart.`);
    },
    [products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string | undefined, quantity: number) => {
      const clamped = Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(quantity)));
      setCartItems((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: clamped }
            : item
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, variantId?: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const cartSummary = useMemo(
    () => calculateCartSummary(cartItems, products, 'standard'),
    [cartItems, products]
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const subscribeRealtime = useCallback((listener: RealtimeListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const value: StoreContextValue = {
    categories,
    brands,
    sellers,
    products,
    catalogLoaded,
    supabaseConnected,
    refreshCatalog,
    user,
    authToken,
    login,
    register,
    claimAdmin,
    logout,
    setVerifiedUser,
    updateProfile,
    favorites,
    toggleFavorite,
    notifications,
    unreadNotificationCount,
    markNotificationsRead,
    pushPermission,
    requestPushPermission,
    cartItems,
    cartSummary,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    governorate,
    setGovernorate,
    showToast,
    subscribeRealtime,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export type OrderUpdatedEvent = { type: 'order:updated' | 'order:created'; order: Order };
