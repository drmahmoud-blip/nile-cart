import type { Brand, Category, FilterState, Product, SortOption } from '../types/commerce';

export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function searchProducts(
  products: Product[],
  rawQuery: string,
  brands: Brand[],
  categories: Category[]
): Product[] {
  const q = normalizeQuery(rawQuery);
  if (!q) return products;

  const brandMap = new Map(brands.map((b) => [b.id, b.name.toLowerCase()]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
  const tokens = q.split(' ');

  return products.filter((p) => {
    const brandName = brandMap.get(p.brandId) ?? '';
    const catName = categoryMap.get(p.categoryId) ?? '';
    const specText = Object.entries(p.specifications)
      .map(([k, v]) => `${k} ${v}`)
      .join(' ')
      .toLowerCase();
    const haystack = [
      p.title.toLowerCase(),
      p.shortDescription.toLowerCase(),
      brandName,
      catName,
      ...p.keywords.map((k) => k.toLowerCase()),
      specText,
    ].join(' ');

    return tokens.every((token) => haystack.includes(token));
  });
}

export function filterProducts(products: Product[], filters: FilterState): Product[] {
  return products.filter((p) => {
    if (filters.categoryId && p.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.brandIds.length > 0 && !filters.brandIds.includes(p.brandId)) {
      return false;
    }
    if (typeof filters.minPrice === 'number' && p.price < filters.minPrice) {
      return false;
    }
    if (typeof filters.maxPrice === 'number' && p.price > filters.maxPrice) {
      return false;
    }
    if (typeof filters.minRating === 'number') {
      if (typeof p.rating !== 'number' || p.rating < filters.minRating) {
        return false;
      }
    }
    if (filters.inStockOnly && p.stockStatus !== 'in-stock') {
      return false;
    }
    for (const [attrKey, selectedValues] of Object.entries(filters.attributes)) {
      if (selectedValues.length === 0) continue;
      const specVal = p.specifications[attrKey];
      const variantMatch = p.variants?.some(
        (v) => v.attributes[attrKey] && selectedValues.includes(v.attributes[attrKey])
      );
      if ((!specVal || !selectedValues.includes(specVal)) && !variantMatch) {
        return false;
      }
    }
    return true;
  });
}

export function sortProducts(products: Product[], sort: SortOption): Product[] {
  const copy = [...products];
  copy.sort((a, b) => {
    switch (sort) {
      case 'price-asc':
        if (a.price !== b.price) return a.price - b.price;
        break;
      case 'price-desc':
        if (a.price !== b.price) return b.price - a.price;
        break;
      case 'rating-desc': {
        const ra = typeof a.rating === 'number' ? a.rating : -1;
        const rb = typeof b.rating === 'number' ? b.rating : -1;
        if (ra !== rb) return rb - ra;
        break;
      }
      case 'newest': {
        const da = Date.parse(a.createdAt) || 0;
        const db = Date.parse(b.createdAt) || 0;
        if (da !== db) return db - da;
        break;
      }
      case 'featured':
      default: {
        const fa = a.isFeatured ? 1 : 0;
        const fb = b.isFeatured ? 1 : 0;
        if (fa !== fb) return fb - fa;
        break;
      }
    }
    const titleCmp = a.title.localeCompare(b.title);
    if (titleCmp !== 0) return titleCmp;
    return a.id.localeCompare(b.id);
  });
  return copy;
}

export function extractAttributeOptions(
  products: Product[],
  keys: string[]
): Record<string, string[]> {
  const result: Record<string, Set<string>> = {};
  for (const key of keys) {
    result[key] = new Set<string>();
  }
  for (const p of products) {
    for (const key of keys) {
      if (p.specifications[key]) {
        result[key].add(p.specifications[key]);
      }
      if (p.variants) {
        for (const v of p.variants) {
          if (v.attributes[key]) {
            result[key].add(v.attributes[key]);
          }
        }
      }
    }
  }
  const out: Record<string, string[]> = {};
  for (const key of keys) {
    const vals = Array.from(result[key]).sort();
    if (vals.length > 1) out[key] = vals;
  }
  return out;
}
