import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { STORE_CONFIG } from '../config/store';
import { computeDiscountPercent } from '../lib/currency';
import { ProductCard } from '../components/product/ProductCard';
import { StoreImage } from '../components/ui/StoreImage';

export const HomePage: React.FC = () => {
  const { categories, products } = useStore();

  const deals = products
    .filter((p) => p.stockStatus === 'in-stock' && computeDiscountPercent(p.oldPrice, p.price) !== null)
    .slice(0, 4);

  const popular = products.filter((p) => p.isFeatured).slice(0, 8);

  return (
    <div className="space-y-8 pb-8">
      {/* 1. Hero Campaign Banner */}
      <section className="bg-[#131F2A] text-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold text-[#F7C948] tracking-wide">
              NileCart Egypt · Electronics Marketplace
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] leading-tight text-balance">
              {STORE_CONFIG.tagline}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              Explore smartphones, ultrabooks, 4K QLED televisions, studio audio, and gaming setups priced clearly in EGP with real-time order status tracking.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/search"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-bold text-sm rounded-md transition-colors"
              >
                <span>Shop All Electronics</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/search?deals=1"
                className="inline-flex items-center gap-2 px-4 py-3 border border-white/25 hover:bg-white/10 text-white font-semibold text-sm rounded-md transition-colors"
              >
                <span>View Deals</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-md overflow-hidden border border-white/10 bg-[#172533] aspect-[16/9]">
              <StoreImage
                src="/images/hero/electronics-hero.svg"
                alt="NileCart featured laptop and smartphone electronics showcase"
                fit="contain"
                loading="eager"
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
        {/* 2. Demo Service Information Strip */}
        <section
          aria-label="Store information"
          className="bg-white border border-[#D5D9D9] rounded-md px-4 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#565959]"
        >
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#1676A8] shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#17212B]">Demo delivery information</div>
              <div>Free illustrative standard delivery on orders over EGP 5,000</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-[#1676A8] shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#17212B]">Sample returns policy</div>
              <div>14-day demo return policy for unopened electronics</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#067D62] shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#17212B]">Demo storefront notice</div>
              <div>Catalog, stock, and checkout simulation for preview</div>
            </div>
          </div>
        </section>

        {/* 3. Category Shortcut Tiles */}
        <section aria-labelledby="categories-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="categories-heading" className="font-display font-bold text-xl text-[#17212B]">
              Shop by Department
            </h2>
            <Link to="/search" className="text-sm font-medium text-[#1676A8] hover:underline">
              Browse catalog
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="bg-white border border-[#D5D9D9] rounded-md p-3 flex flex-col items-center text-center hover:border-[#1676A8] hover:shadow-sm transition-all group"
              >
                <div className="w-full aspect-square bg-[#F8FAFC] rounded mb-2.5 p-2 flex items-center justify-center">
                  <StoreImage src={cat.image} alt={cat.name} className="w-full h-full" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[#17212B] group-hover:text-[#1676A8]">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Featured Deals Rail */}
        {deals.length > 0 && (
          <section aria-labelledby="deals-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="deals-heading" className="font-display font-bold text-xl text-[#17212B]">
                Featured Deals in EGP
              </h2>
              <Link to="/search?deals=1" className="text-sm font-medium text-[#1676A8] hover:underline">
                See all deals
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {deals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* 5. Popular Electronics Grid */}
        <section aria-labelledby="popular-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="popular-heading" className="font-display font-bold text-xl text-[#17212B]">
              Popular Electronics
            </h2>
            <Link to="/search" className="text-sm font-medium text-[#1676A8] hover:underline">
              Explore all {products.length} products
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {popular.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
