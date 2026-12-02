import { STORE_CONFIG } from '../config/store.ts';
import type { CartItem, Product, ProductVariant } from '../types/commerce.ts';

export const MAX_QTY_PER_LINE = STORE_CONFIG.maxQuantityPerLine;

export function resolveSelectedVariant(
  product: Product,
  variantId?: string
): ProductVariant | undefined {
  if (!product.variants || product.variants.length === 0) return undefined;
  if (!variantId) return product.variants[0];
  return product.variants.find((v) => v.id === variantId);
}

export function getVariantUnitPrice(product: Product, variant?: ProductVariant): number {
  const delta = variant?.priceDelta ?? 0;
  return Math.max(1, Math.round(product.price + delta));
}

export function isProductPurchasable(product: Product, variantId?: string): boolean {
  if (product.stockStatus === 'out-of-stock') return false;
  if (product.variants && product.variants.length > 0) {
    const v = resolveSelectedVariant(product, variantId);
    if (!v) return false;
    return v.stockStatus === 'in-stock';
  }
  return true;
}

export type HydratedCartLine = {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type CartSummary = {
  lines: HydratedCartLine[];
  totalUnits: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  freeShippingRemaining: number;
};

export function sanitizeCartItems(
  rawItems: unknown,
  products: Product[]
): { items: CartItem[]; removedStaleCount: number } {
  if (!Array.isArray(rawItems)) return { items: [], removedStaleCount: 0 };
  const productMap = new Map(products.map((p) => [p.id, p]));
  const merged = new Map<string, CartItem>();
  let removedStaleCount = 0;

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      removedStaleCount++;
      continue;
    }
    const candidate = entry as Partial<CartItem>;
    if (typeof candidate.productId !== 'string') {
      removedStaleCount++;
      continue;
    }
    const product = productMap.get(candidate.productId);
    if (!product || product.stockStatus === 'out-of-stock') {
      removedStaleCount++;
      continue;
    }

    let resolvedVariantId: string | undefined;
    if (product.variants && product.variants.length > 0) {
      const requestedId = typeof candidate.variantId === 'string' ? candidate.variantId : undefined;
      const foundVariant = requestedId
        ? product.variants.find((v) => v.id === requestedId)
        : product.variants[0];
      if (!foundVariant || foundVariant.stockStatus === 'out-of-stock') {
        removedStaleCount++;
        continue;
      }
      resolvedVariantId = foundVariant.id;
    }

    const qty =
      typeof candidate.quantity === 'number' && Number.isFinite(candidate.quantity)
        ? Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(candidate.quantity)))
        : 1;

    const key = `${product.id}::${resolvedVariantId ?? 'base'}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity = Math.min(MAX_QTY_PER_LINE, existing.quantity + qty);
    } else {
      merged.set(key, {
        productId: product.id,
        variantId: resolvedVariantId,
        quantity: qty,
      });
    }
  }

  return { items: Array.from(merged.values()), removedStaleCount };
}

export function calculateCartSummary(
  items: CartItem[],
  products: Product[],
  deliveryOption: 'standard' | 'express' = 'standard'
): CartSummary {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const lines: HydratedCartLine[] = [];
  let totalUnits = 0;
  let subtotal = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product || product.stockStatus === 'out-of-stock') continue;
    const variant = item.variantId
      ? product.variants?.find((v) => v.id === item.variantId)
      : product.variants?.[0];
    if (product.variants && product.variants.length > 0 && (!variant || variant.stockStatus === 'out-of-stock')) {
      continue;
    }
    const qty = Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(item.quantity)));
    const unitPrice = getVariantUnitPrice(product, variant);
    const lineTotal = unitPrice * qty;
    lines.push({ product, variant, quantity: qty, unitPrice, lineTotal });
    totalUnits += qty;
    subtotal += lineTotal;
  }

  let shippingFee = 0;
  if (lines.length > 0) {
    if (deliveryOption === 'express') {
      shippingFee = STORE_CONFIG.expressShippingFee;
    } else {
      shippingFee = subtotal >= STORE_CONFIG.freeShippingThreshold ? 0 : STORE_CONFIG.standardShippingFee;
    }
  }

  const freeShippingRemaining =
    subtotal >= STORE_CONFIG.freeShippingThreshold
      ? 0
      : Math.max(0, STORE_CONFIG.freeShippingThreshold - subtotal);

  return {
    lines,
    totalUnits,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    freeShippingRemaining,
  };
}
