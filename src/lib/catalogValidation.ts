import type { Brand, Category, Product, Seller } from '../types/commerce';

export function validateCatalogIntegrity(
  products: Product[],
  categories: Category[],
  brands: Brand[],
  sellers: Seller[]
): string[] {
  const errors: string[] = [];
  const categoryIds = new Set(categories.map((c) => c.id));
  const brandIds = new Set(brands.map((b) => b.id));
  const sellerIds = new Set(sellers.map((s) => s.id));
  const productIds = new Set<string>();
  const productSlugs = new Set<string>();

  for (const p of products) {
    if (productIds.has(p.id)) errors.push(`Duplicate product id: ${p.id}`);
    productIds.add(p.id);

    if (productSlugs.has(p.slug)) errors.push(`Duplicate product slug: ${p.slug}`);
    productSlugs.add(p.slug);

    if (!categoryIds.has(p.categoryId)) errors.push(`Product ${p.id} invalid categoryId: ${p.categoryId}`);
    if (!brandIds.has(p.brandId)) errors.push(`Product ${p.id} invalid brandId: ${p.brandId}`);
    if (!sellerIds.has(p.sellerId)) errors.push(`Product ${p.id} invalid sellerId: ${p.sellerId}`);

    if (!Number.isFinite(p.price) || p.price <= 0) {
      errors.push(`Product ${p.id} invalid price: ${p.price}`);
    }
    if (typeof p.oldPrice === 'number' && p.oldPrice <= p.price) {
      errors.push(`Product ${p.id} oldPrice (${p.oldPrice}) must be > price (${p.price})`);
    }
    if (typeof p.rating === 'number' && (p.rating < 0 || p.rating > 5)) {
      errors.push(`Product ${p.id} invalid rating: ${p.rating}`);
    }
    if (typeof p.reviewCount === 'number' && (!Number.isInteger(p.reviewCount) || p.reviewCount < 0)) {
      errors.push(`Product ${p.id} invalid reviewCount: ${p.reviewCount}`);
    }
    if (!p.image || p.gallery.length === 0) {
      errors.push(`Product ${p.id} must have image and non-empty gallery`);
    }
    if (p.stockStatus !== 'in-stock' && p.stockStatus !== 'out-of-stock') {
      errors.push(`Product ${p.id} invalid stockStatus`);
    }
    if (p.variants) {
      const vIds = new Set<string>();
      for (const v of p.variants) {
        if (vIds.has(v.id)) errors.push(`Product ${p.id} duplicate variant id: ${v.id}`);
        vIds.add(v.id);
        if (p.price + v.priceDelta <= 0) {
          errors.push(`Product ${p.id} variant ${v.id} results in non-positive price`);
        }
      }
    }
  }

  return errors;
}
