import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { STORE_CONFIG } from '../config/store';
import { calculateCartSummary } from '../lib/cartCalculations';
import { formatEGP } from '../lib/currency';
import { apiRequest } from '../lib/apiClient';
import type { Order } from '../types/commerce';

type CheckoutErrors = Partial<Record<'fullName' | 'email' | 'phone' | 'address', string>>;

export const CheckoutPage: React.FC = () => {
  const {
    cartItems,
    products,
    user,
    authToken,
    governorate: defaultGov,
    clearCart,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [governorate, setGovernorate] = useState(user?.governorate || defaultGov);
  const [address, setAddress] = useState(user?.address || '');
  const [building, setBuilding] = useState('');
  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card_demo'>('cod');
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone);
      if (user.governorate) setGovernorate(user.governorate);
      if (user.address) setAddress((prev) => prev || user.address);
    }
  }, [user]);

  const summary = calculateCartSummary(cartItems, products, deliveryOption);

  if (summary.lines.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">Checkout Unavailable</h1>
        <p className="text-sm text-[#565959]">
          Your shopping cart is empty. Add electronics to your cart before checking out.
        </p>
        <Link
          to="/search"
          className="inline-block px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const validate = (): boolean => {
    const next: CheckoutErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      next.phone = 'Enter a valid Egyptian phone number (e.g. 01012345678).';
    }
    if (address.trim().length < 5) {
      next.address = 'Please enter a street address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        token: authToken,
        body: {
          items: cartItems,
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          governorate,
          address: address.trim(),
          building: building.trim(),
          deliveryOption,
          paymentMethod,
        },
      });
      clearCart();
      showToast(`Order ${res.order.id} confirmed.`);
      navigate(`/order-confirmation/${res.order.id}`, { state: { order: res.order } });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place demo order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">Demo Checkout</h1>
        <span className="text-xs text-[#565959]">
          Simulated checkout · No real payment credentials collected
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-red-50 border border-[#B12704] text-sm text-[#B12704] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Contact & Shipping */}
          <section className="bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#17212B]">1. Contact &amp; Delivery Address</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                  placeholder="e.g. Omar Abdelrahman"
                />
                {errors.fullName && <p className="text-xs text-[#B12704] mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                  placeholder="name@example.com"
                />
                {errors.email && <p className="text-xs text-[#B12704] mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Egyptian Mobile Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                  placeholder="01012345678"
                />
                {errors.phone && <p className="text-xs text-[#B12704] mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="chk-gov" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Governorate (Demo Destination) *
                </label>
                <select
                  id="chk-gov"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chk-address" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Street Address *
                </label>
                <input
                  id="chk-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                  placeholder="Street, district, landmark"
                />
                {errors.address && <p className="text-xs text-[#B12704] mt-1">{errors.address}</p>}
              </div>

              <div>
                <label htmlFor="chk-building" className="block text-xs font-semibold text-[#17212B] mb-1">
                  Building / Apt (Optional)
                </label>
                <input
                  id="chk-building"
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                  placeholder="Floor / Apt"
                />
              </div>
            </div>
          </section>

          {/* Delivery Option */}
          <section className="bg-white border border-[#D5D9D9] rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#17212B]">2. Delivery Method (Demo)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-3.5 border border-[#D5D9D9] rounded-md cursor-pointer hover:border-[#1676A8]">
                <input
                  type="radio"
                  name="delivery-opt"
                  checked={deliveryOption === 'standard'}
                  onChange={() => setDeliveryOption('standard')}
                  className="mt-1"
                />
                <div className="text-sm">
                  <div className="font-semibold text-[#17212B]">Standard Demo Courier</div>
                  <div className="text-xs text-[#565959]">
                    {summary.subtotal >= STORE_CONFIG.freeShippingThreshold
                      ? 'Free over EGP 5,000'
                      : formatEGP(STORE_CONFIG.standardShippingFee)}
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 border border-[#D5D9D9] rounded-md cursor-pointer hover:border-[#1676A8]">
                <input
                  type="radio"
                  name="delivery-opt"
                  checked={deliveryOption === 'express'}
                  onChange={() => setDeliveryOption('express')}
                  className="mt-1"
                />
                <div className="text-sm">
                  <div className="font-semibold text-[#17212B]">Express Demo Courier</div>
                  <div className="text-xs text-[#565959] tabular-nums">
                    {formatEGP(STORE_CONFIG.expressShippingFee)}
                  </div>
                </div>
              </label>
            </div>
          </section>

          {/* Payment Simulation */}
          <section className="bg-white border border-[#D5D9D9] rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#17212B]">3. Payment Selection (Simulation)</h2>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3 p-3 border border-[#D5D9D9] rounded-md cursor-pointer">
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                />
                <span className="text-sm font-medium text-[#17212B]">Cash on delivery — simulation</span>
              </label>
              <label className="flex items-center gap-3 p-3 border border-[#D5D9D9] rounded-md cursor-pointer">
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentMethod === 'card_demo'}
                  onChange={() => setPaymentMethod('card_demo')}
                />
                <span className="text-sm font-medium text-[#17212B]">Card payment — demo only (no card entry)</span>
              </label>
            </div>
          </section>
        </div>

        {/* Summary Side Panel */}
        <aside className="lg:col-span-4 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#17212B]">Order Summary</h2>
          <div className="divide-y divide-[#EAEDED] max-h-60 overflow-y-auto">
            {summary.lines.map((line) => (
              <div
                key={`${line.product.id}-${line.variant?.id ?? 'base'}`}
                className="py-2.5 flex justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#17212B] truncate">{line.product.title}</div>
                  <div className="text-[#565959]">Qty: {line.quantity}</div>
                </div>
                <div className="font-semibold tabular-nums shrink-0">{formatEGP(line.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#EAEDED] pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#565959]">Subtotal</span>
              <span className="tabular-nums font-medium">{formatEGP(summary.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#565959]">Demo Shipping</span>
              <span className="tabular-nums font-medium">
                {summary.shippingFee === 0 ? 'Free' : formatEGP(summary.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-[#EAEDED]">
              <span>Order Total</span>
              <span className="text-[#B12704] tabular-nums">{formatEGP(summary.total)}</span>
            </div>
          </div>

          <div className="p-3 bg-[#F8FAFC] border border-[#EAEDED] rounded text-xs text-[#565959] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#067D62] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Demo notice: Placing this order creates an illustrative order record for tracking and notifications; no real charge occurs.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 bg-[#F7C948] hover:bg-[#E8B72E] disabled:opacity-60 text-[#17212B] font-bold text-sm rounded-md transition-colors"
          >
            {submitting ? 'Submitting Demo Order...' : 'Place Demo Order'}
          </button>
        </aside>
      </form>
    </div>
  );
};
