import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ChevronRight, Heart, ShieldCheck, ShoppingCart, Truck } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { computeDiscountPercent, formatEGP } from '../lib/currency';
import {
  getVariantUnitPrice,
  isProductPurchasable,
  MAX_QTY_PER_LINE,
} from '../lib/cartCalculations';
import { StoreImage } from '../components/ui/StoreImage';
import { RatingStars } from '../components/product/RatingStars';
import { ProductCard } from '../components/product/ProductCard';

export const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    products,
    categories,
    brands,
    sellers,
    favorites,
    toggleFavorite,
    addToCart,
    setCartDrawerOpen,
  } = useStore();

  const product = products.find((p) => p.slug === slug);

  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.gallery[0] || product.image);
      setSelectedVariantId(product.variants?.[0]?.id);
      setQuantity(1);
    }
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 4);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#17212B]">Product Not Found</h1>
        <p className="text-sm text-[#565959]">
          This item may have been removed or the product link is invalid.
        </p>
        <Link
          to="/search"
          className="inline-block px-5 py-2.5 bg-[#F7C948] text-[#17212B] font-semibold rounded-md text-sm"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const brand = brands.find((b) => b.id === product.brandId);
  const seller = sellers.find((s) => s.id === product.sellerId);
  const selectedVariant = product.variants?.find((v) => v.id === selectedVariantId);
  const unitPrice = getVariantUnitPrice(product, selectedVariant);
  const discount = computeDiscountPercent(product.oldPrice, unitPrice);
  const purchasable = isProductPurchasable(product, selectedVariantId);
  const isFav = favorites.includes(product.id);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#565959] flex-wrap">
        <Link to="/" className="hover:text-[#1676A8] hover:underline">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        {category && (
          <>
            <Link to={`/category/${category.slug}`} className="hover:text-[#1676A8] hover:underline">
              {category.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </>
        )}
        <span className="text-[#17212B] font-medium truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Main PDP 3-column grid */}
      <div className="bg-white border border-[#D5D9D9] rounded-md p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-[#F8FAFC] border border-[#EAEDED] rounded-md aspect-square flex items-center justify-center p-6">
            <StoreImage
              src={selectedImage || product.image}
              alt={product.title}
              fit="contain"
              loading="eager"
              className="w-full h-full max-h-96"
            />
          </div>

          {product.gallery.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {product.gallery.map((imgUrl, idx) => {
                const active = (selectedImage || product.image) === imgUrl;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(imgUrl)}
                    aria-label={`View gallery image ${idx + 1}`}
                    className={`w-16 h-16 rounded border p-1.5 bg-[#F8FAFC] shrink-0 transition-colors ${
                      active ? 'border-[#1676A8] ring-2 ring-[#1676A8]/30' : 'border-[#D5D9D9]'
                    }`}
                  >
                    <StoreImage src={imgUrl} alt={`${product.title} view ${idx + 1}`} className="w-full h-full" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Center: Details, Variants, Features */}
        <div className="lg:col-span-4 space-y-4">
          <div className="space-y-1.5 border-b border-[#EAEDED] pb-4">
            <div className="text-xs font-medium text-[#1676A8]">
              {brand?.name} · {category?.name}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-[#17212B] leading-snug">
              {product.title}
            </h1>
            <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
          </div>

          <p className="text-sm text-[#17212B] leading-relaxed">{product.description}</p>

          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-[#17212B]">
                Configuration: <span className="font-normal text-[#565959]">{selectedVariant?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3 py-2 text-xs font-semibold rounded border transition-colors ${
                        active
                          ? 'border-[#1676A8] bg-[#F0F8FF] text-[#17212B]'
                          : 'border-[#D5D9D9] bg-white text-[#565959] hover:border-[#17212B]'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border-t border-[#EAEDED] pt-4 space-y-2">
            <h2 className="font-display font-bold text-sm text-[#17212B]">Key Highlights</h2>
            <ul className="space-y-1.5 text-sm text-[#17212B]">
              {product.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#067D62] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Distinct Purchase Panel / Buy Box */}
        <aside className="lg:col-span-3 border border-[#D5D9D9] rounded-md p-5 bg-[#F8FAFC] space-y-4">
          <div className="space-y-1">
            <div className="text-2xl font-extrabold text-[#B12704] tabular-nums">
              {formatEGP(unitPrice)}
            </div>
            {discount && product.oldPrice && (
              <div className="flex items-center gap-2 text-xs">
                <span className="line-through text-[#565959] tabular-nums">
                  {formatEGP(product.oldPrice)}
                </span>
                <span className="font-bold text-[#B12704] tabular-nums">Save {discount}%</span>
              </div>
            )}
            <p className="text-xs text-[#565959]">All prices in EGP (illustrative demo price)</p>
          </div>

          <div className="text-sm font-semibold">
            {purchasable ? (
              <span className="text-[#067D62]">In Stock (Demo inventory)</span>
            ) : (
              <span className="text-[#B12704]">Currently Out of Stock</span>
            )}
          </div>

          {selectedVariant && (
            <p className="text-xs text-[#565959] font-mono">SKU: {selectedVariant.sku}</p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="pdp-qty" className="block text-xs font-semibold text-[#17212B]">
              Quantity
            </label>
            <select
              id="pdp-qty"
              value={quantity}
              disabled={!purchasable}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-[#D5D9D9] rounded-md bg-white"
            >
              {Array.from({ length: MAX_QTY_PER_LINE }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'unit' : 'units'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!purchasable}
              onClick={() => {
                addToCart(product.id, selectedVariant?.id, quantity);
                setCartDrawerOpen(true);
              }}
              className={`w-full py-2.5 px-4 rounded-md text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                purchasable
                  ? 'bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B]'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{purchasable ? 'Add to Cart' : 'Unavailable'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              className="w-full py-2 px-4 rounded-md text-xs font-semibold border border-[#D5D9D9] bg-white hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <Heart
                className={`w-4 h-4 ${isFav ? 'fill-[#B12704] text-[#B12704]' : 'text-[#565959]'}`}
                aria-hidden="true"
              />
              <span>{isFav ? 'Saved in Favorites' : 'Add to Favorites'}</span>
            </button>
          </div>

          <div className="border-t border-[#D5D9D9] pt-3 space-y-2 text-xs text-[#565959]">
            <div className="flex items-start gap-2">
              <Truck className="w-4 h-4 text-[#1676A8] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{product.deliveryLabel || 'Illustrative delivery estimate'}</span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#067D62] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Sold by {seller?.displayName ?? 'NileCart Retail (Demo)'}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Specifications Table */}
      <section className="bg-white border border-[#D5D9D9] rounded-md p-5 sm:p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[#17212B]">Technical Specifications</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody>
              {Object.entries(product.specifications).map(([key, val]) => (
                <tr key={key} className="border-b border-[#EAEDED]">
                  <th className="py-2.5 pr-4 text-left font-semibold text-[#565959] w-1/3 bg-[#F8FAFC] px-3">
                    {key}
                  </th>
                  <td className="py-2.5 px-3 text-[#17212B]">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl text-[#17212B]">Related in {category?.name}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
