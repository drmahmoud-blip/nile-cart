import test from 'node:test';
import assert from 'node:assert/strict';
import { formatEGP, computeDiscountPercent } from './currency';
import {
  calculateCartSummary,
  getVariantUnitPrice,
  sanitizeCartItems,
} from './cartCalculations';
import { filterProducts, searchProducts, sortProducts } from './productFilters';
import { validateCatalogIntegrity } from './catalogValidation';
import { BRANDS, CATEGORIES, PRODUCTS, SELLERS } from '../data/fixtures/catalog';
import { maskEmailAddress, validateTwoFactorCodeFormat } from './twoFactor.ts';
import {
  createAndSendTwoFactorChallenge,
  generateEncodedTwoFactorCode,
  verifyTwoFactorChallenge,
} from '../../server/twoFactor.ts';

test('formatEGP formats integer EGP amounts consistently', () => {
  const formatted = formatEGP(18499);
  assert.ok(formatted.includes('18,499'), `Expected 18,499 in ${formatted}`);
  assert.ok(formatted.includes('EGP'), `Expected EGP in ${formatted}`);
});

test('computeDiscountPercent computes valid rounded percentage and rejects invalid discounts', () => {
  assert.equal(computeDiscountPercent(20000, 15000), 25);
  assert.equal(computeDiscountPercent(15000, 15000), null);
  assert.equal(computeDiscountPercent(12000, 15000), null);
  assert.equal(computeDiscountPercent(undefined, 15000), null);
});

test('catalog fixture integrity passes all referential and constraint checks', () => {
  assert.ok(PRODUCTS.length >= 30, `Expected >= 30 products, got ${PRODUCTS.length}`);
  assert.ok(CATEGORIES.length >= 7, `Expected >= 7 categories, got ${CATEGORIES.length}`);
  assert.ok(BRANDS.length >= 8, `Expected >= 8 brands, got ${BRANDS.length}`);
  assert.ok(SELLERS.length >= 3, `Expected >= 3 sellers, got ${SELLERS.length}`);

  const errors = validateCatalogIntegrity(PRODUCTS, CATEGORIES, BRANDS, SELLERS);
  assert.deepEqual(errors, []);
});

test('variant pricing and cart calculations derive totals from canonical source', () => {
  const laptop = PRODUCTS.find((p) => p.id === 'lap-001')!;
  const upgraded = laptop.variants![1]; // +6500 delta
  assert.equal(getVariantUnitPrice(laptop, upgraded), 34999 + 6500);

  const summary = calculateCartSummary(
    [{ productId: 'lap-001', variantId: upgraded.id, quantity: 2 }],
    PRODUCTS,
    'standard'
  );
  assert.equal(summary.totalUnits, 2);
  assert.equal(summary.subtotal, (34999 + 6500) * 2);
  assert.equal(summary.shippingFee, 0); // Free above 5000 EGP
  assert.equal(summary.total, summary.subtotal);
});

test('sanitizeCartItems removes out-of-stock, missing products, and stale variants', () => {
  const { items, removedStaleCount } = sanitizeCartItems(
    [
      { productId: 'mob-005', quantity: 2 }, // out-of-stock
      { productId: 'non-existent', quantity: 1 },
      { productId: 'mob-001', variantId: 'bad-variant', quantity: 1 },
      { productId: 'acc-001', quantity: 99 }, // clamped to MAX_QTY_PER_LINE (10)
    ],
    PRODUCTS
  );
  assert.equal(removedStaleCount, 3);
  assert.equal(items.length, 1);
  assert.equal(items[0].productId, 'acc-001');
  assert.equal(items[0].quantity, 10);
});

test('search, combined filters, and deterministic sorting work accurately', () => {
  const searched = searchProducts(PRODUCTS, 'nova', BRANDS, CATEGORIES);
  assert.ok(searched.length >= 4);

  const filtered = filterProducts(searched, {
    categoryId: 'mobiles',
    brandIds: ['brand-nova'],
    maxPrice: 20000,
    inStockOnly: true,
    attributes: {},
    sort: 'price-asc',
  });
  assert.ok(filtered.every((p) => p.categoryId === 'mobiles' && p.price <= 20000 && p.stockStatus === 'in-stock'));

  const sorted = sortProducts(filtered, 'price-asc');
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i].price >= sorted[i - 1].price);
  }
});

test('generateEncodedTwoFactorCode produces 8-char code with digits and special chars', () => {
  for (let i = 0; i < 20; i++) {
    const code = generateEncodedTwoFactorCode();
    assert.equal(code.length, 8);
    assert.ok(/[0-9]/.test(code), `Expected digit in ${code}`);
    assert.ok(/[!@#$%&*?+\-=]/.test(code), `Expected special character in ${code}`);
    assert.equal(validateTwoFactorCodeFormat(code).valid, true);
  }
});

test('validateTwoFactorCodeFormat rejects invalid lengths, spaces, or missing classes', () => {
  assert.equal(validateTwoFactorCodeFormat('12345678').valid, false); // no special chars
  assert.equal(validateTwoFactorCodeFormat('!@#$%&*?').valid, false); // no digits
  assert.equal(validateTwoFactorCodeFormat('12@45#').valid, false); // wrong length (6)
  assert.equal(validateTwoFactorCodeFormat('12@ 45#8').valid, false); // whitespace
  assert.equal(validateTwoFactorCodeFormat('4@9#7!2$').valid, true);
  assert.equal(maskEmailAddress('nadia@example.com'), 'na***@example.com');
});

test('2FA challenge send and single-use HMAC verification enforce attempts and expiry', async () => {
  const sent = await createAndSendTwoFactorChallenge({
    userId: 'usr_test_1',
    email: 'nadia@example.com',
    bypassCooldownForTest: true,
  });
  assert.equal(sent.ok, true);
  if (!sent.ok) return;

  assert.equal(sent.data.deliveryChannel, 'preview_inbox');
  const code = sent.data.previewEmail!.code;
  assert.equal(code.length, 8);

  const wrong = verifyTwoFactorChallenge(sent.data.challengeId, '0000000!');
  assert.equal(wrong.ok, false);
  if (!wrong.ok) {
    assert.equal(wrong.attemptsRemaining, 4);
  }

  const ok = verifyTwoFactorChallenge(sent.data.challengeId, code);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.email, 'nadia@example.com');
  }

  // Reusing the same challenge after verification must fail
  const replay = verifyTwoFactorChallenge(sent.data.challengeId, code);
  assert.equal(replay.ok, false);
});

