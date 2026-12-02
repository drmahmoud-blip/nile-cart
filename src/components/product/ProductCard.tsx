import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../../app/providers/StoreProvider';
import { computeDiscountPercent, formatEGP } from '../../lib/currency';
import { isProductPurchasable } from '../../lib/cartCalculations';
import type { Product } from '../../types/commerce';
import { StoreImage } from '../ui/StoreImage';
import { RatingStars } from './RatingStars';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { brands, favorites, toggleFavorite, addToCart } = useStore();
  const brand = brands.find((b) => b.id === product.brandId);
  const discount = computeDiscountPercent(product.oldPrice, product.price);
  const isFav = favorites.includes(product.id);
  const purchasable = isProductPurchasable(product);

  const badgeText =
    product.badge === 'deal'
      ? 'Deal'
      : product.badge === 'bestseller'
        ? 'Bestseller'
        : product.badge === 'new'
          ? 'New arrival'
          : null;

  return (
    <article className="bg-white border border-[#D5D9D9] rounded-md flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm overflow-hidden">
      <div>
        <div className="relative bg-[#F8FAFC] border-b border-[#EAEDED] aspect-[4/3] flex items-center justify-center p-4">
          <Link
            to={`/product/${product.slug}`}
            className="w-full h-full flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#1676A8] rounded"
            aria-label={product.title}
          >
            <StoreImage
              src={product.image}
              alt={product.title}
              fit="contain"
              className="w-full h-full max-h-44"
            />
          </Link>

          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={isFav ? `Remove ${product.title} from favorites` : `Save ${product.title} to favorites`}
            aria-pressed={isFav}
            className="absolute top-2.5 right-2.5 w-9 h-9 rounded-md bg-white/90 border border-[#D5D9D9] flex items-center justify-center text-[#565959] hover:text-[#B12704] hover:border-[#B12704] transition-colors focus-visible:outline-2 focus-visible:outline-[#1676A8]"
          >
            <Heart
              className={`w-4 h-4 ${isFav ? 'fill-[#B12704] text-[#B12704]' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#565959]">
            <span className="truncate font-medium">
              {brand?.name ?? 'NileCart'}
              {badgeText ? ` · ${badgeText}` : ''}
            </span>
          </div>

          <h3 className="text-sm font-semibold text-[#17212B] leading-snug line-clamp-2 min-h-[2.5rem]">
            <Link
              to={`/product/${product.slug}`}
              className="hover:text-[#1676A8] focus-visible:outline-2 focus-visible:outline-[#1676A8] rounded"
            >
              {product.title}
            </Link>
          </h3>

          <div className="min-h-[1.25rem]">
            <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
          </div>

          <div className="pt-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-lg font-bold text-[#B12704] tabular-nums">
                {formatEGP(product.price)}
              </span>
              {discount && product.oldPrice && (
                <span className="text-xs text-[#565959] line-through tabular-nums">
                  {formatEGP(product.oldPrice)}
                </span>
              )}
              {discount && (
                <span className="text-xs font-semibold text-[#B12704] tabular-nums">
                  -{discount}%
                </span>
              )}
            </div>
            <p className="text-xs text-[#565959] mt-0.5 truncate">
              {product.stockStatus === 'out-of-stock'
                ? 'Out of stock (demo)'
                : product.deliveryLabel || 'Illustrative delivery estimate'}
            </p>
          </div>
        </div>
      </div>

      <div className="px-3.5 pb-3.5 pt-1">
        <button
          type="button"
          disabled={!purchasable}
          onClick={() => addToCart(product.id, product.variants?.[0]?.id, 1)}
          className={`w-full min-h-[40px] px-3 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1676A8] ${
            purchasable
              ? 'bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] cursor-pointer'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{purchasable ? 'Add to Cart' : 'Unavailable'}</span>
        </button>
      </div>
    </article>
  );
};
