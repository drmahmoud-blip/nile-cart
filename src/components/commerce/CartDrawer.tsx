import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../app/providers/StoreProvider';
import { formatEGP } from '../../lib/currency';
import { MAX_QTY_PER_LINE } from '../../lib/cartCalculations';
import { StoreImage } from '../ui/StoreImage';

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cartSummary,
    updateCartQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!cartDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div className="fixed inset-0 bg-black/50" onClick={() => setCartDrawerOpen(false)} />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D5D9D9] bg-[#131F2A] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F7C948]" aria-hidden="true" />
            <h2 className="font-display font-bold text-base">
              Shopping Cart ({cartSummary.totalUnits})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping cart"
            className="p-1.5 rounded hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cartSummary.lines.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <ShoppingBag className="w-12 h-12 mx-auto text-slate-300" aria-hidden="true" />
              <p className="text-base font-semibold text-[#17212B]">Your cart is empty</p>
              <p className="text-sm text-[#565959]">
                Browse mobiles, laptops, TVs, audio, and gaming gear to add items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/search');
                }}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
              >
                Explore Electronics
              </button>
            </div>
          ) : (
            cartSummary.lines.map((line) => (
              <div
                key={`${line.product.id}-${line.variant?.id ?? 'base'}`}
                className="flex gap-3.5 pb-4 border-b border-[#EAEDED]"
              >
                <Link
                  to={`/product/${line.product.slug}`}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-20 h-20 bg-[#F8FAFC] border border-[#EAEDED] rounded p-1.5 shrink-0"
                >
                  <StoreImage src={line.product.image} alt={line.product.title} className="w-full h-full" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${line.product.slug}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="text-sm font-semibold text-[#17212B] hover:text-[#1676A8] line-clamp-2"
                  >
                    {line.product.title}
                  </Link>
                  {line.variant && (
                    <p className="text-xs text-[#565959] mt-0.5">{line.variant.label}</p>
                  )}
                  <p className="text-sm font-bold text-[#B12704] mt-1 tabular-nums">
                    {formatEGP(line.lineTotal)}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-[#D5D9D9] rounded">
                      <button
                        type="button"
                        onClick={() =>
                          line.quantity > 1
                            ? updateCartQuantity(line.product.id, line.variant?.id, line.quantity - 1)
                            : removeFromCart(line.product.id, line.variant?.id)
                        }
                        aria-label={`Decrease quantity for ${line.product.title}`}
                        className="p-1.5 hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        disabled={line.quantity >= MAX_QTY_PER_LINE}
                        onClick={() =>
                          updateCartQuantity(line.product.id, line.variant?.id, line.quantity + 1)
                        }
                        aria-label={`Increase quantity for ${line.product.title}`}
                        className="p-1.5 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(line.product.id, line.variant?.id)}
                      aria-label={`Remove ${line.product.title}`}
                      className="text-xs text-[#565959] hover:text-[#B12704] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cartSummary.lines.length > 0 && (
          <div className="p-5 border-t border-[#D5D9D9] bg-[#F8FAFC] space-y-3">
            {cartSummary.freeShippingRemaining > 0 ? (
              <p className="text-xs text-[#565959]">
                Add <span className="font-semibold text-[#17212B] tabular-nums">{formatEGP(cartSummary.freeShippingRemaining)}</span> more for free demo standard shipping.
              </p>
            ) : (
              <p className="text-xs font-medium text-[#067D62]">
                Eligible for free demo standard shipping across Egypt.
              </p>
            )}
            <div className="flex items-center justify-between text-base font-bold">
              <span>Subtotal ({cartSummary.totalUnits} items)</span>
              <span className="text-[#B12704] tabular-nums">{formatEGP(cartSummary.subtotal)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-2.5 px-3 text-center text-sm font-semibold border border-[#D5D9D9] bg-white hover:bg-slate-50 rounded-md"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="py-2.5 px-3 text-center text-sm font-semibold bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] rounded-md"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
