export const STORE_CONFIG = {
  name: 'NileCart',
  fullName: 'NileCart Electronics',
  tagline: 'Your next upgrade starts here.',
  arabicTagline: 'كل احتياجاتك التقنية في مكان واحد.',
  currency: 'EGP' as const,
  demoNotice:
    'Demo storefront: products, prices, sellers, ratings, stock, and delivery information are illustrative and are not live offers.',
  freeShippingThreshold: 5000,
  standardShippingFee: 85,
  expressShippingFee: 165,
  maxQuantityPerLine: 10,
  governorates: [
    'Cairo (Demo)',
    'Giza (Demo)',
    'Alexandria (Demo)',
    'Dakahlia (Demo)',
    'Sharqia (Demo)',
    'Qalyubia (Demo)',
    'Red Sea (Demo)',
    'Aswan (Demo)',
  ],
  departmentLinks: [
    { label: 'Mobiles', slug: 'mobiles' },
    { label: 'Laptops', slug: 'laptops' },
    { label: 'TVs', slug: 'tvs' },
    { label: 'Audio', slug: 'audio' },
    { label: 'Gaming', slug: 'gaming' },
    { label: 'Smart Watches', slug: 'watches' },
    { label: 'Accessories', slug: 'accessories' },
  ],
};

export const ORDER_STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Packing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending Confirmation',
  confirmed: 'Confirmed',
  processing: 'Packing at Warehouse',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
