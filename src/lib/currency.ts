export const formatEGP = (amount: number): string => {
  if (!Number.isFinite(amount)) return 'EGP 0';
  return new Intl.NumberFormat('en-EG', {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
};

export const formatEgyptianArabicEGP = (amount: number): string => {
  if (!Number.isFinite(amount)) return '٠ ج.م.';
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
};

export const computeDiscountPercent = (oldPrice: number | undefined, currentPrice: number): number | null => {
  if (
    typeof oldPrice !== 'number' ||
    !Number.isFinite(oldPrice) ||
    !Number.isFinite(currentPrice) ||
    currentPrice <= 0 ||
    oldPrice <= currentPrice
  ) {
    return null;
  }
  const pct = Math.round(((oldPrice - currentPrice) / oldPrice) * 100);
  return pct > 0 ? pct : null;
};
