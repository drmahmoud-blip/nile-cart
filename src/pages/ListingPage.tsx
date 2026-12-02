import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { computeDiscountPercent, formatEGP } from '../lib/currency';
import {
  extractAttributeOptions,
  filterProducts,
  searchProducts,
  sortProducts,
} from '../lib/productFilters';
import type { FilterState, SortOption } from '../types/commerce';
import { ProductCard } from '../components/product/ProductCard';
import { FilterDrawer, FilterSidebar } from '../components/filters/FilterSidebar';

const CATEGORY_ATTR_KEYS: Record<string, string[]> = {
  mobiles: ['Storage', 'RAM'],
  laptops: ['RAM', 'Storage'],
  tvs: ['Screen Size', 'Panel'],
  audio: ['Type', 'Connection'],
  gaming: ['Platform', 'Accessory Type'],
  watches: ['Compatibility', 'Water Rating'],
  accessories: ['Type', 'Compatibility'],
};

export const ListingPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, brands, products } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeCategory = slug ? categories.find((c) => c.slug === slug) : undefined;
  const query = searchParams.get('q') || '';
  const dealsOnly = searchParams.get('deals') === '1';

  const initialBrandIds = searchParams.get('brands')?.split(',').filter(Boolean) ?? [];
  const initialSort = (searchParams.get('sort') as SortOption) || 'featured';

  const [filters, setFilters] = useState<FilterState>({
    categoryId: activeCategory?.id,
    brandIds: initialBrandIds,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    minRating: searchParams.get('rating') ? Number(searchParams.get('rating')) : undefined,
    inStockOnly: searchParams.get('inStock') === '1',
    attributes: {},
    sort: initialSort,
  });

  // Keep category synced when route param changes
  const effectiveFilters: FilterState = useMemo(
    () => ({
      ...filters,
      categoryId: activeCategory ? activeCategory.id : filters.categoryId,
    }),
    [activeCategory, filters]
  );

  const clearAll = () => {
    setFilters({
      categoryId: activeCategory?.id,
      brandIds: [],
      minPrice: undefined,
      maxPrice: undefined,
      minRating: undefined,
      inStockOnly: false,
      attributes: {},
      sort: 'featured',
    });
    if (dealsOnly || query) {
      const next = new URLSearchParams();
      if (query) next.set('q', query);
      setSearchParams(next);
    }
  };

  const baseSearched = useMemo(() => {
    let list = query ? searchProducts(products, query, brands, categories) : products;
    if (dealsOnly) {
      list = list.filter((p) => computeDiscountPercent(p.oldPrice, p.price) !== null);
    }
    return list;
  }, [brands, categories, dealsOnly, products, query]);

  const attributeOptions = useMemo(() => {
    const catKey = activeCategory?.id || effectiveFilters.categoryId;
    const keys = catKey ? CATEGORY_ATTR_KEYS[catKey] ?? [] : ['Storage', 'RAM'];
    const pool = catKey ? baseSearched.filter((p) => p.categoryId === catKey) : baseSearched;
    return extractAttributeOptions(pool, keys);
  }, [activeCategory?.id, baseSearched, effectiveFilters.categoryId]);

  const filtered = useMemo(
    () => sortProducts(filterProducts(baseSearched, effectiveFilters), effectiveFilters.sort),
    [baseSearched, effectiveFilters]
  );

  // Active filter chips
  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (!activeCategory && effectiveFilters.categoryId) {
    const c = categories.find((cat) => cat.id === effectiveFilters.categoryId);
    if (c) {
      chips.push({
        key: `cat-${c.id}`,
        label: `Department: ${c.name}`,
        onRemove: () => setFilters((f) => ({ ...f, categoryId: undefined })),
      });
    }
  }
  for (const bId of effectiveFilters.brandIds) {
    const b = brands.find((br) => br.id === bId);
    if (b) {
      chips.push({
        key: `brand-${bId}`,
        label: `Brand: ${b.name}`,
        onRemove: () =>
          setFilters((f) => ({ ...f, brandIds: f.brandIds.filter((id) => id !== bId) })),
      });
    }
  }
  if (typeof effectiveFilters.minPrice === 'number') {
    chips.push({
      key: 'minPrice',
      label: `Min ${formatEGP(effectiveFilters.minPrice)}`,
      onRemove: () => setFilters((f) => ({ ...f, minPrice: undefined })),
    });
  }
  if (typeof effectiveFilters.maxPrice === 'number') {
    chips.push({
      key: 'maxPrice',
      label: `Max ${formatEGP(effectiveFilters.maxPrice)}`,
      onRemove: () => setFilters((f) => ({ ...f, maxPrice: undefined })),
    });
  }
  if (typeof effectiveFilters.minRating === 'number') {
    chips.push({
      key: 'rating',
      label: `${effectiveFilters.minRating}+ stars`,
      onRemove: () => setFilters((f) => ({ ...f, minRating: undefined })),
    });
  }
  if (effectiveFilters.inStockOnly) {
    chips.push({
      key: 'inStock',
      label: 'In stock only',
      onRemove: () => setFilters((f) => ({ ...f, inStockOnly: false })),
    });
  }
  for (const [k, vals] of Object.entries(effectiveFilters.attributes)) {
    for (const v of vals) {
      chips.push({
        key: `attr-${k}-${v}`,
        label: `${k}: ${v}`,
        onRemove: () =>
          setFilters((f) => {
            const nextArr = (f.attributes[k] ?? []).filter((x) => x !== v);
            const nextAttrs = { ...f.attributes };
            if (nextArr.length === 0) delete nextAttrs[k];
            else nextAttrs[k] = nextArr;
            return { ...f, attributes: nextAttrs };
          }),
      });
    }
  }

  if (slug && !activeCategory) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl">Category Not Found</h1>
        <p className="text-sm text-[#565959]">The requested electronics department does not exist.</p>
        <Link
          to="/search"
          className="inline-block px-5 py-2.5 bg-[#F7C948] text-[#17212B] font-semibold rounded-md text-sm"
        >
          Browse All Electronics
        </Link>
      </div>
    );
  }

  const pageTitle = activeCategory
    ? activeCategory.name
    : dealsOnly
      ? 'Featured Electronics Deals'
      : query
        ? `Search results for "${query}"`
        : 'All Electronics';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#565959]">
        <Link to="/" className="hover:text-[#1676A8] hover:underline">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="text-[#17212B] font-medium">{pageTitle}</span>
      </nav>

      {/* Header + Controls */}
      <div className="bg-white border border-[#D5D9D9] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[#17212B]">{pageTitle}</h1>
          <p className="text-xs text-[#565959] mt-0.5 tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
            {activeCategory ? ` · ${activeCategory.description}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 border border-[#D5D9D9] rounded-md text-xs font-semibold bg-white hover:bg-slate-50"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Filters</span>
          </button>

          <label htmlFor="sort-select" className="text-xs text-[#565959] whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-select"
            value={effectiveFilters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as SortOption }))}
            className="px-3 py-2 text-xs font-medium border border-[#D5D9D9] rounded-md bg-white text-[#17212B]"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating-desc">Customer Rating</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#D5D9D9] rounded text-xs font-medium text-[#17212B] hover:border-[#B12704]"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3 text-[#565959]" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-[#1676A8] hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#D5D9D9] rounded-md p-4">
          <FilterSidebar
            categories={categories}
            brands={brands}
            filters={effectiveFilters}
            attributeOptions={attributeOptions}
            hideCategoryFilter={Boolean(activeCategory)}
            onChange={setFilters}
            onClearAll={clearAll}
          />
        </aside>

        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-md p-10 text-center space-y-3">
              <h2 className="font-display font-bold text-lg text-[#17212B]">No matching products found</h2>
              <p className="text-sm text-[#565959] max-w-md mx-auto">
                Try clearing some filters or browsing one of our electronics departments.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-4 py-2 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] font-semibold text-xs rounded-md"
                >
                  Reset Filters
                </button>
                <Link
                  to="/search"
                  onClick={clearAll}
                  className="px-4 py-2 border border-[#D5D9D9] bg-white hover:bg-slate-50 text-xs font-semibold rounded-md"
                >
                  Browse All Electronics
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        brands={brands}
        filters={effectiveFilters}
        attributeOptions={attributeOptions}
        hideCategoryFilter={Boolean(activeCategory)}
        onChange={setFilters}
        onClearAll={clearAll}
      />
    </div>
  );
};
