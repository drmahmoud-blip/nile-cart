import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { formatEGP } from '../lib/currency';
import { MAX_QTY_PER_LINE } from '../lib/cartCalculations';
import { StoreImage } from '../components/ui/StoreImage';

export const CartPage: React.FC = () => {
  const { cartSummary, updateCartQuantity, removeFromCart, clearCart } = useStore();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">
          Shopping Cart ({cartSummary.totalUnits})
        </h1>
        {cartSummary.lines.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-[#B12704] hover:underline"
          >
            Clear cart
          </button>
        )}
      </div>

      {cartSummary.lines.length === 0 ? (
        <div className="bg-white border border-[#D5D9D9] rounded-md p-12 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 mx-auto text-slate-300" aria-hidden="true" />
          <h2 className="font-display font-bold text-lg text-[#17212B]">Your NileCart basket is empty</h2>
          <p className="text-sm text-[#565959] max-w-md mx-auto">
            Browse our catalog of smartphones, laptops, 4K TVs, audio gear, and accessories.
          </p>
          <Link
            to="/search"
            className="inline-block px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-[#D5D9D9] rounded-md divide-y divide-[#EAEDED]">
            {cartSummary.lines.map((line) => (
              <div
                key={`${line.product.id}-${line.variant?.id ?? 'base'}`}
                className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
              >
                <Link
                  to={`/product/${line.product.slug}`}
                  className="w-24 h-24 bg-[#F8FAFC] border border-[#EAEDED] rounded p-2 shrink-0"
                >
                  <StoreImage src={line.product.image} alt={line.product.title} className="w-full h-full" />
                </Link>

                <div className="flex-1 min-w-0 space-y-1">
                  <Link
                    to={`/product/${line.product.slug}`}
                    className="font-semibold text-base text-[#17212B] hover:text-[#1676A8]"
                  >
                    {line.product.title}
                  </Link>
                  {line.variant && (
                    <p className="text-xs text-[#565959]">Variant: {line.variant.label}</p>
                  )}
                  <p className="text-xs text-[#067D62]">In Stock (Demo inventory)</p>
                  <p className="text-xs text-[#565959] tabular-nums">
                    Unit price: {formatEGP(line.unitPrice)}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3">
                  <div className="text-base font-bold text-[#B12704] tabular-nums">
                    {formatEGP(line.lineTotal)}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#D5D9D9] rounded bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          line.quantity > 1
                            ? updateCartQuantity(line.product.id, line.variant?.id, line.quantity - 1)
                            : removeFromCart(line.product.id, line.variant?.id)
                        }
                        aria-label={`Decrease quantity for ${line.product.title}`}
                        className="p-2 hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-semibold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        disabled={line.quantity >= MAX_QTY_PER_LINE}
                        onClick={() =>
                          updateCartQuantity(line.product.id, line.variant?.id, line.quantity + 1)
                        }
                        aria-label={`Increase quantity for ${line.product.title}`}
                        className="p-2 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(line.product.id, line.variant?.id)}
                      aria-label={`Remove ${line.product.title}`}
                      className="p-2 text-[#565959] hover:text-[#B12704]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#D5D9D9] rounded-md p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#17212B]">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-[#EAEDED] pb-4">
              <div className="flex justify-between">
                <span className="text-[#565959]">Subtotal ({cartSummary.totalUnits} items)</span>
                <span className="font-semibold tabular-nums">{formatEGP(cartSummary.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#565959]">Demo Standard Shipping</span>
                <span className="font-semibold tabular-nums">
                  {cartSummary.shippingFee === 0 ? 'Free' : formatEGP(cartSummary.shippingFee)}
                </span>
              </div>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Estimated Total</span>
              <span className="text-[#B12704] tabular-nums">{formatEGP(cartSummary.total)}</span>
            </div>
            <p className="text-xs text-[#565959]">
              Maximum {MAX_QTY_PER_LINE} units per line item. Demo checkout simulates order placement.
            </p>
            <div className="space-y-2.5 pt-1">
              <Link
                to="/checkout"
                className="block w-full py-2.5 px-4 text-center bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-bold text-sm rounded-md"
              >
                Proceed to Checkout
              </Link>
              <Link
                to="/search"
                className="block w-full py-2 px-4 text-center border border-[#D5D9D9] hover:bg-slate-50 text-xs font-semibold rounded-md"
              >
                Continue Shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
