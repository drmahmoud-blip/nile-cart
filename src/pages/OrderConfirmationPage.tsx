import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { apiRequest } from '../lib/apiClient';
import { formatEGP } from '../lib/currency';
import { ORDER_STATUS_LABELS } from '../config/store';
import { useStore } from '../app/providers/StoreProvider';
import type { Order } from '../types/commerce';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const { user } = useStore();
  const initialOrder = (location.state as { order?: Order } | null)?.order ?? null;
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);

  useEffect(() => {
    if (!orderId) return;
    apiRequest<{ order: Order }>(`/api/orders/${orderId}`)
      .then((res) => setOrder(res.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-sm text-[#565959]">
        Loading demo order confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl">Order Not Found</h1>
        <Link to="/" className="inline-block px-5 py-2.5 bg-[#F7C948] font-semibold rounded-md text-sm">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-[#D5D9D9] rounded-md p-6 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-8 h-8 text-[#067D62] shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h1 className="font-display font-bold text-2xl text-[#17212B]">
              Demo Order Confirmed — {order.id}
            </h1>
            <p className="text-sm text-[#565959]">
              This is a demo order. No real order was sent and no payment was processed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#F8FAFC] border border-[#EAEDED] rounded-md text-xs">
          <div>
            <div className="text-[#565959]">Tracking Code</div>
            <div className="font-mono font-semibold text-[#17212B] mt-0.5">{order.trackingCode}</div>
          </div>
          <div>
            <div className="text-[#565959]">Current Status</div>
            <div className="font-semibold text-[#067D62] mt-0.5">
              {ORDER_STATUS_LABELS[order.status] || order.status}
            </div>
          </div>
          <div>
            <div className="text-[#565959]">Destination</div>
            <div className="font-semibold text-[#17212B] mt-0.5">{order.governorate}</div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <h2 className="font-display font-bold text-sm text-[#17212B]">Items Ordered</h2>
          <div className="divide-y divide-[#EAEDED] border border-[#EAEDED] rounded-md">
            {order.items.map((item, i) => (
              <div key={`${item.productId}-${i}`} className="p-3 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <Package className="w-4 h-4 text-[#565959] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-medium text-[#17212B] truncate">{item.title}</div>
                    <div className="text-xs text-[#565959]">
                      {item.variantLabel ? `${item.variantLabel} · ` : ''}Qty {item.quantity}
                    </div>
                  </div>
                </div>
                <span className="font-semibold tabular-nums shrink-0">{formatEGP(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#EAEDED] text-base font-bold">
          <span>Demo Total</span>
          <span className="text-[#B12704] tabular-nums">{formatEGP(order.total)}</span>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {user && (
            <Link
              to="/account?tab=orders"
              className="px-5 py-2.5 bg-[#131F2A] text-white font-semibold text-sm rounded-md hover:bg-[#263746]"
            >
              Track in My Account
            </Link>
          )}
          <Link
            to="/search"
            className="px-5 py-2.5 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-sm rounded-md"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};
