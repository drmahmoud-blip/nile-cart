---
name: amazon-eg-inspired-electronics-store
version: 2.0.0
description: Executable design and engineering skill for building a responsive Egyptian electronics marketplace with a high-quality Amazon.eg-inspired experience, structured mock commerce data, and rigorous agent QA.
---

# Skill: Build an Egyptian Electronics Marketplace (Amazon.eg-Inspired)

## 0. Mission and quality bar

You are an autonomous senior product designer, e-commerce UX architect, React/TypeScript engineer, and QA engineer.

Build a complete, usable electronics storefront for the Egyptian market. The result must be more than a static landing page: shoppers must be able to discover products, search, filter, inspect product details, manage a cart, and complete a clearly simulated checkout.

The visual direction is inspired by common marketplace patterns visible on large e-commerce sites, including Amazon.eg: layered utility header, prominent search, department navigation, promotional merchandising, dense product discovery, practical filters, price emphasis, and cart-first shopping flows.

**Important reference limitation:** Do not claim pixel-perfect extraction or exact measurements from Amazon.eg unless the reference page was actually inspected in the current task and its measurements were recorded. If the reference page cannot be read, use this skill's explicit design specification as a considered approximation. Do not copy Amazon trademarks, logo, proprietary assets, source code, or claim affiliation. Use an original store identity (working name: **NileCart**) and original or appropriately licensed assets.

### Primary outcome

Deliver:
- A complete responsive homepage.
- Search results and category listing pages.
- Product detail pages with gallery, variants, specifications, and purchase panel.
- Working cart with persistence.
- Validated mock checkout and demo order confirmation.
- Coherent structured mock catalog, categories, brands, sellers, variants, and promotions.
- Accessible interactions and responsive behavior.
- Repeatable validation evidence.

### Non-goals unless separately requested

- Real payment processing.
- Real inventory or order fulfillment.
- Real customer accounts or authentication.
- Real seller onboarding.
- Scraping Amazon.eg content, reviews, prices, images, or customer data.
- Fake urgency, fabricated scarcity, or claims that demo data is live.

Never collect card numbers, CVVs, passwords, or other sensitive payment credentials in a mock checkout.

---

## 1. Mandatory agent execution protocol

Follow these phases in order. Do not skip to coding before completing discovery and design decisions.

### Phase 1 — Inspect the project

1. Inspect the repository tree, package manager, scripts, framework, routes, styling system, existing UI components, state management, tests, and asset directories.
2. Read the existing README and project-specific instructions.
3. Identify what can be reused. Do not replace a healthy architecture simply because another stack is preferred.
4. Determine whether the app is blank, partially implemented, or an existing storefront.
5. Record the available commands for development, linting, type checking, tests, and production build.
6. If the project is empty, use the recommended stack in Section 4.

**Deliverable:** a concise implementation plan and a list of existing conventions to preserve.

### Phase 2 — Inspect and translate the visual reference

If a browser/reference tab is available:
1. Inspect the page at desktop and mobile widths.
2. Record the visible page hierarchy, header layers, container alignment, navigation, hero composition, section order, card geometry, typography hierarchy, spacing rhythm, and responsive changes.
3. Inspect at least the homepage and one listing/product experience if available.
4. Record observations separately from assumptions.
5. Do not copy protected logos, exact product copy, imagery, or proprietary assets.

If the reference is unavailable:
- State that exact inspection was not possible.
- Use the design specification in Section 5.
- Do not invent measurements and describe them as observed facts.

**Deliverable:** a short reference analysis with:
- Observed patterns.
- Inferred patterns.
- Proposed implementation values.
- Any unresolved visual assumptions.

### Phase 3 — Define design and data contracts

Before building pages:
1. Define global design tokens.
2. Define shared layout primitives.
3. Define product, category, brand, seller, variant, promotion, cart, and order types.
4. Define repository/service interfaces so mock data can later be replaced by an API.
5. Define route structure and state ownership.
6. Define image naming and fallback conventions.

**Deliverable:** tokens, TypeScript types, route map, data schema, and component plan.

### Phase 4 — Implement the experience

Implement in this order:
1. Global styles, typography, and design tokens.
2. Shared site shell: header, search, department navigation, footer, mobile navigation.
3. Data fixtures and repository functions.
4. Product card, price, rating, badges, gallery, and specification components.
5. Homepage merchandising.
6. Category and search results with filtering and sorting.
7. Product detail page.
8. Cart and persistence.
9. Mock checkout and confirmation.
10. Empty, error, loading, and fallback states.

Do not build every page as a separate visual island. Reuse the same layout, tokens, data, and components.

### Phase 5 — Functional and visual QA

1. Run lint, typecheck, tests, and production build when available.
2. Open and inspect every route.
3. Test every visible interactive control.
4. Check responsive layouts at the target viewports in Section 13.
5. Fix defects and repeat the relevant checks.
6. Capture screenshots if the environment supports it.
7. Compare the result against the acceptance checklist in Section 16.

### Phase 6 — Report honestly

Report what was implemented, the checks actually run, their results, and all known limitations. Never claim a feature works unless it was exercised or tested.

---

## 2. Decision rules

- Prefer existing project conventions over introducing new dependencies.
- Prefer small, composable components over giant page components.
- Prefer pure functions for filtering, sorting, pricing, and cart calculations.
- Keep mock data separate from presentation components.
- Keep demo-only behavior clearly labeled.
- Do not add controls that do nothing.
- Do not use fake loading delays.
- Do not fabricate reference measurements, live market prices, stock, reviews, delivery estimates, or seller identities.
- When a required asset is missing, use a consistent designed fallback rather than a broken image.
- If a requirement conflicts with repository constraints, implement the closest safe equivalent and explain the trade-off.
- Do not stop after the homepage; all required routes must work.

---

## 3. Product and UX principles

The store should feel like a practical, high-trust retail marketplace:
- Information-rich, but easy to scan.
- Product-first rather than decorative.
- Strong search and category discovery.
- Clear price, discount, delivery, and stock information.
- Consistent card layouts and predictable interactions.
- Minimal visual noise.
- Clear distinction between actual functionality and demo simulation.

Use original branding. Suggested working identity:
- Store name: **NileCart**
- Tagline: “Your next upgrade starts here.”
- Arabic tagline: “كل احتياجاتك التقنية في مكان واحد.”

The name and copy must be easy to replace through a central configuration file.

---

## 4. Technical architecture

### 4.1 Preferred stack for a new project

Use:
- React + TypeScript.
- Vite.
- React Router.
- Tailwind CSS or the project's existing styling system.
- Lucide React for icons.
- Context + `useReducer` or a lightweight state library for cart state.
- Local TypeScript/JSON fixtures for mock data.
- `localStorage` for cart persistence only; never store sensitive checkout data.
- Vitest + React Testing Library when available.
- Playwright or the existing browser test tool for end-to-end checks when available.

Do not install a second router, styling system, or state library if the project already has a suitable one.

### 4.2 Suggested project structure

Adapt this to the existing repository; do not create unused folders or abstractions.

```text
src/
  app/
    App.tsx
    router.tsx
    providers/
      CartProvider.tsx
  components/
    layout/
      SiteHeader.tsx
      SearchBar.tsx
      DepartmentNav.tsx
      MegaMenu.tsx
      MobileNav.tsx
      SiteFooter.tsx
    product/
      ProductCard.tsx
      ProductGrid.tsx
      ProductGallery.tsx
      ProductPrice.tsx
      RatingStars.tsx
      ProductBadges.tsx
      VariantSelector.tsx
      SpecificationTable.tsx
    commerce/
      CartDrawer.tsx
      CartItem.tsx
      QuantityStepper.tsx
      OrderSummary.tsx
    filters/
      FilterSidebar.tsx
      FilterDrawer.tsx
      ActiveFilterChips.tsx
    ui/
      Button.tsx
      Input.tsx
      Select.tsx
      Checkbox.tsx
      Breadcrumbs.tsx
      Skeleton.tsx
      EmptyState.tsx
      Toast.tsx
  pages/
    HomePage.tsx
    SearchPage.tsx
    CategoryPage.tsx
    ProductPage.tsx
    CartPage.tsx
    CheckoutPage.tsx
    OrderConfirmationPage.tsx
    NotFoundPage.tsx
  data/
    fixtures/
      products.ts
      categories.ts
      brands.ts
      sellers.ts
      promotions.ts
    repositories/
      productRepository.ts
      categoryRepository.ts
  hooks/
    useCart.ts
    useDebounce.ts
    useLocalStorage.ts
  lib/
    currency.ts
    productFilters.ts
    cartCalculations.ts
    formatters.ts
  config/
    store.ts
  types/
    commerce.ts
  styles/
    tokens.css
    globals.css
```

### 4.3 Repository abstraction

UI components must not import raw fixture arrays directly. Use repository/service functions so the mock source can later be replaced by an API.

```ts
export interface ProductRepository {
  getAll(): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
  getByCategory(categoryId: string): Promise<Product[]>;
  search(query: string): Promise<Product[]>;
  getFeatured(): Promise<Product[]>;
}
```

The mock implementation may return local fixtures. Keep the interface asynchronous to model future network behavior without pretending a live API exists.

### 4.4 State ownership

- Cart state belongs in one shared provider/store.
- Search query may live in the URL query string so results can be bookmarked.
- Category and filter state should be reflected in URL parameters where practical.
- Product gallery selection is local to the product page.
- Mobile menu, mega menu, and filter drawer state belongs to the relevant layout/page component.
- Checkout form state should not be persisted in localStorage.
- Avoid duplicated derived state; calculate totals and result counts from source data.

### 4.5 Route contract

Minimum routes:

| Route | Purpose |
|---|---|
| `/` | Homepage |
| `/search?q=...` | Search results |
| `/category/:slug` | Category listing |
| `/product/:slug` | Product detail |
| `/cart` | Cart |
| `/checkout` | Mock checkout |
| `/order-confirmation/:orderId` | Demo confirmation |
| `*` | Not found |

Direct navigation and refresh must work on all routes in the local app environment.

---

## 5. Design system and visual specification

The values below are **implementation targets**, not claims about exact Amazon.eg measurements. If actual reference inspection yields better measured values, record the evidence and adjust consistently.

### 5.1 Visual palette

Define tokens centrally:

| Token | Value | Purpose |
|---|---|---|
| `--color-ink` | `#17212B` | Main text |
| `--color-header` | `#131F2A` | Main header |
| `--color-header-alt` | `#263746` | Secondary navigation |
| `--color-accent` | `#F7C948` | Primary action |
| `--color-accent-hover` | `#E8B72E` | Hover |
| `--color-link` | `#1676A8` | Links |
| `--color-price` | `#B12704` | Price emphasis |
| `--color-surface` | `#FFFFFF` | Cards and panels |
| `--color-page` | `#EAEDED` | Page background |
| `--color-border` | `#D5D9D9` | Borders |
| `--color-muted` | `#565959` | Secondary text |
| `--color-success` | `#067D62` | Success |
| `--color-danger` | `#B12704` | Errors |

Use CSS variables. Do not scatter raw color values throughout components.

### 5.2 Typography

- Use a readable sans-serif stack such as Inter with system fallbacks.
- Ensure Arabic glyph support; choose an Arabic-capable fallback such as Noto Sans Arabic when available.
- Use a consistent type scale.
- Product titles should be readable and clamped consistently in cards.
- Prices must be visually prominent but not overpower product names.
- Avoid very small text for delivery, rating, stock, and form errors.
- Support mixed Arabic/English text and bidirectional numbers without clipping.

Suggested scale:
- Page title: 28–32px desktop, 24–28px mobile.
- Section title: 20–24px.
- Product title: 14–16px.
- Body: 14–16px.
- Supporting metadata: 12–13px, never below 12px for essential content.

### 5.3 Container and spacing

Proposed targets:
- Main max-width: 1440px.
- Desktop page gutters: 24px.
- Tablet gutters: 20px.
- Mobile gutters: 12–16px.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48px.
- Standard card border: 1px solid `--color-border`.
- Card radius: 4–8px; avoid excessive pill-shaped cards.
- Use a consistent vertical rhythm between sections.

### 5.4 Header geometry and behavior

Build a layered header:

**Primary row**
- Original wordmark at the left.
- Delivery location selector.
- Flexible search field with a clear submit affordance.
- Account entry.
- Orders entry.
- Cart with live total-unit badge.

**Secondary row**
- “All departments” / category menu.
- Department links: Mobiles, Computers, TVs, Audio, Gaming, Smart Watches, Accessories.
- Deals link.
- Optional short service message.

Proposed desktop targets:
- Primary row height: approximately 64–72px.
- Secondary row height: approximately 38–44px.
- Search field occupies the largest flexible width.
- Header content aligns with the main page container.
- Keep interactive hit areas large enough for mouse and touch.

Behavior:
- Mega menu opens by click and supports keyboard operation.
- Close menu on Escape and outside click.
- Do not rely on hover alone.
- Search submits on Enter and button click.
- Cart badge updates immediately after cart changes.
- Sticky header is optional; if enabled, prevent content from being obscured.

**Mobile header**
- Compact top row with menu, wordmark, and cart.
- Search occupies a separate full-width row.
- Department shortcuts use horizontal scrolling or a drawer.
- Use a mobile navigation drawer with focus management.
- Do not compress all desktop controls into one line.

### 5.5 Homepage section hierarchy

Implement these sections in this order unless the inspected reference strongly suggests otherwise:

1. Main header and department navigation.
2. Hero campaign banner with one primary message and CTA.
3. Trust/service information strip.
4. Category shortcut tiles.
5. Featured deals rail.
6. Popular electronics product grid.
7. Category-specific merchandising panels (e.g. Computing, Audio, Gaming).
8. Recently viewed or recommended items only if meaningful.
9. Footer.

Hero requirements:
- Use a high-quality original/appropriately licensed visual.
- Desktop: wide banner with readable text overlay or adjacent copy panel.
- Mobile: crop or use a mobile-specific asset; never allow text to become unreadable.
- One clear CTA.
- Avoid fake countdowns, fabricated “ending soon” claims, or false scarcity.

Service strip:
- Use only generic demo messaging such as “Demo delivery information” and “Sample returns policy”.
- Do not imply real coverage or service guarantees.

### 5.6 Product card contract

Every card must support:
- Product image area with reserved dimensions.
- Brand label.
- Product title (clamped to a consistent number of lines).
- Rating and review count only if present in fixture data.
- Current EGP price.
- Optional previous price and computed discount.
- Optional deal/new/bestseller badge.
- Optional demo delivery label.
- Add-to-cart action.
- Optional wishlist only if it has real state and behavior.

Proposed card targets:
- Desktop grid: 4 columns at medium desktop, 5 only when content width supports readable cards.
- Tablet: 3 columns where space permits.
- Mobile: 2 columns at widths where titles and buttons remain usable.
- Product media area: consistent 1:1 or 4:5 ratio; choose one and apply consistently.
- Use `object-fit: contain` for isolated product photography.
- Avoid card height changes when optional content is missing.

Interaction:
- Product title/image navigates to detail.
- Add-to-cart does not trigger card navigation.
- Provide accessible confirmation (toast or live region).
- Visible focus and hover states.
- No nested buttons or links.

### 5.7 Listing and search layout

Desktop:
- Breadcrumb and page title.
- Result count.
- Left filter sidebar.
- Sort control above product grid.
- Active filter chips.
- Responsive grid.

Mobile:
- Page title and result count.
- Sort and Filter controls.
- Filter drawer with apply/clear behavior.
- Active filter chips that wrap or scroll without overflow.
- Product grid.

Filters:
- Category.
- Brand.
- Price range.
- Minimum rating.
- Stock status, only if stock field exists.
- Optional key technical attributes per category (e.g. RAM/storage for laptops, storage for phones).

### 5.8 Product detail layout

Desktop:
- Breadcrumb.
- Left: product gallery.
- Center: title, brand, rating, description, key features.
- Right: visually distinct purchase panel/buy box.
- Lower sections: specifications, description, related products.

Mobile:
- Breadcrumb.
- Gallery first.
- Title and rating.
- Price and variant selection.
- Purchase controls.
- Specifications and description.

Purchase panel must clearly show:
- Current price.
- Previous price/discount only if mathematically valid.
- Selected variant.
- Quantity selector.
- Add-to-cart.
- Stock state from mock fixture.
- Demo shipping/returns text.

### 5.9 Cart and checkout layout

Cart:
- Clear page title and item count.
- Product row with image, title, variant, price, quantity, remove action.
- Order summary panel.
- Continue shopping and checkout actions.
- Empty cart state.

Checkout:
- Contact and delivery form.
- Delivery method/policy text clearly marked demo.
- Demo payment method selector.
- Order summary.
- Clear demo notice before submission.

---

## 6. Mock commerce data engine

### 6.1 Data realism rules

Create a coherent catalog of at least **30 products** across at least **7 categories**. Use fictional brands and generic model names unless real brand/model information is deliberately sourced and accurately represented. Do not imply official affiliation.

Mock data must be:
- Internally consistent.
- Diverse in category, price, brand, rating, stock state, and specifications.
- Connected through valid category, brand, seller, and variant IDs.
- Clearly identified as demo data.
- Stored outside UI components.

Do not use arbitrary repeated filler descriptions or identical images for every product.

### 6.2 Core TypeScript contracts

```ts
export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  parentId?: string;
  image: string;
  sortOrder: number;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
  logo?: string;
};

export type Seller = {
  id: string;
  displayName: string;
  isDemoSeller: true;
};

export type ProductVariant = {
  id: string;
  label: string;
  attributes: Record<string, string>;
  priceDelta: number;
  sku: string;
  stockStatus: "in-stock" | "out-of-stock";
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  brandId: string;
  categoryId: string;
  sellerId: string;
  price: number;
  oldPrice?: number;
  currency: "EGP";
  rating?: number;
  reviewCount?: number;
  image: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  keywords: string[];
  variants?: ProductVariant[];
  badge?: "deal" | "new" | "bestseller";
  stockStatus: "in-stock" | "out-of-stock";
  deliveryLabel?: string;
  isFeatured?: boolean;
  createdAt: string;
};

export type Promotion = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  placement: "hero" | "category" | "product-rail";
  active: boolean;
};
```

Use a single canonical source for product prices and variants. If a selected variant changes price, derive the displayed and cart price from the selected variant; do not hardcode a second value in the UI.

### 6.3 Catalog composition

Minimum recommended distribution:

| Category | Minimum products | Example attributes |
|---|---:|---|
| Mobile phones | 6 | Storage, RAM, screen, camera |
| Laptops | 5 | CPU, RAM, SSD, screen |
| TVs | 4 | Screen size, resolution, panel |
| Audio | 4 | Type, connection, battery |
| Gaming | 4 | Platform, storage, accessory type |
| Smart watches | 3 | Display, battery, compatibility |
| Accessories | 4 | Type, compatibility, connection |

Use at least:
- 8 distinct fictional/demo brands.
- 3 demo seller records.
- 5 products with variants.
- 5 products with valid discounts.
- 3 out-of-stock products.
- Varied ratings and review counts, including products without ratings.
- Distinct price tiers.

### 6.4 Example fixture

The following is an illustrative fictional fixture. Prices are not live market prices.

```ts
const exampleProduct: Product = {
  id: "mob-001",
  slug: "nova-x5-256gb",
  title: "Nova X5 Smartphone, 256GB",
  brandId: "brand-nova",
  categoryId: "mobiles",
  sellerId: "seller-demo-01",
  price: 18499,
  oldPrice: 19999,
  currency: "EGP",
  rating: 4.5,
  reviewCount: 128,
  image: "/images/products/nova-x5-front.webp",
  gallery: [
    "/images/products/nova-x5-front.webp",
    "/images/products/nova-x5-back.webp",
    "/images/products/nova-x5-side.webp"
  ],
  shortDescription: "6.6-inch display and 256GB storage.",
  description: "Fictional demo smartphone used to demonstrate the storefront.",
  features: ["256GB storage", "6.6-inch display", "Dual camera"],
  specifications: {
    Storage: "256GB",
    Display: "6.6-inch",
    Connectivity: "5G (demo specification)"
  },
  keywords: ["phone", "smartphone", "mobile", "nova"],
  variants: [
    {
      id: "nova-x5-256-black",
      label: "256GB / Black",
      attributes: { Storage: "256GB", Color: "Black" },
      priceDelta: 0,
      sku: "NOVA-X5-256-BLK",
      stockStatus: "in-stock"
    },
    {
      id: "nova-x5-256-blue",
      label: "256GB / Blue",
      attributes: { Storage: "256GB", Color: "Blue" },
      priceDelta: 0,
      sku: "NOVA-X5-256-BLU",
      stockStatus: "in-stock"
    }
  ],
  badge: "deal",
  stockStatus: "in-stock",
  deliveryLabel: "Illustrative delivery estimate",
  isFeatured: true,
  createdAt: "2026-01-15"
};
```

Generate a full fixture set following the schema. Ensure every foreign key resolves.

### 6.5 Data validation

Add a development-time validation function or tests to verify:
- Product IDs and slugs are unique.
- Category, brand, and seller references exist.
- Prices are finite and greater than zero.
- `oldPrice`, when present, is greater than current price.
- Ratings are between 0 and 5.
- Review counts are non-negative integers.
- Gallery arrays are non-empty or use a documented fallback.
- Variant IDs are unique within a product.
- Variant price deltas do not create negative prices.
- Stock values use allowed enum values.
- Every product has a category, brand, seller, image, and useful description.

### 6.6 Demo-data disclosure

Display a small but visible notice in the UI and document it in the README:

“Demo storefront: products, prices, sellers, ratings, stock, and delivery information are illustrative and are not live offers.”

Do not show fabricated user reviews as genuine customer testimonials. If sample reviews are required, label each as a fictional demo review.

---

## 7. Image and asset system

### 7.1 Asset directory and naming

Use predictable paths:

```text
public/
  images/
    hero/
      electronics-desktop.webp
      electronics-mobile.webp
    categories/
      mobiles.webp
      laptops.webp
      tvs.webp
      audio.webp
      gaming.webp
      watches.webp
      accessories.webp
    products/
      nova-x5-front.webp
      nova-x5-back.webp
      vertex-14-front.webp
```

### 7.2 Asset rules

- Use original, generated, licensed, or otherwise permitted imagery.
- Never scrape or reuse Amazon listing images without permission.
- Prefer isolated product images on a neutral background.
- Use `object-fit: contain` for product packshots.
- Use `object-fit: cover` for lifestyle/hero imagery.
- Reserve image dimensions to avoid layout shift.
- Lazy-load below-the-fold images.
- Provide descriptive alt text.
- Use a branded neutral fallback when an image fails.
- Do not silently substitute an unrelated product image.
- Use multiple gallery views where the fixture has multiple images.
- Ensure every fixture image path resolves in the project.

### 7.3 Asset QA

Create an asset validation pass that checks local image references. Report missing files. If the environment cannot validate image decoding, say so rather than claiming it did.

---

## 8. Search, filters, sorting, and merchandising

### 8.1 Search

Search across:
- Product title.
- Brand name.
- Category name.
- Keywords.
- Selected technical attributes where appropriate.

Rules:
- Trim and normalize whitespace.
- Case-insensitive matching.
- Support Enter and explicit submit.
- Debounce suggestions if suggestions are implemented.
- Keep query in URL (`/search?q=...`).
- Provide clear-query action.
- Show a useful no-results state with suggestions to clear filters or browse categories.
- Do not imply the query searches live inventory.

### 8.2 Filtering

Implement filters as pure functions where possible.

Rules:
- Category matches exact category ID.
- Brand matches normalized brand ID/name.
- Price range is inclusive.
- Rating threshold includes products at or above threshold.
- Stock filter uses the product's stock field.
- Attribute filters are category-aware.
- Multiple filter groups combine with AND.
- Multiple values inside a single group combine with OR.
- Active filters are visible as removable chips.
- Clear-all resets all filter values.
- Result count derives from the final filtered collection.
- Keep filter state in URL parameters when practical.

### 8.3 Sorting

Support:
- Featured/recommended.
- Price: low to high.
- Price: high to low.
- Rating: high to low.
- Newest.

Sorting must be deterministic. Use title or product ID as a stable tie-breaker. Products without ratings should sort after rated products for rating-descending.

### 8.4 Promotions

- Use a central promotions fixture.
- Every CTA must navigate to a real route or section.
- Promotion dates, countdowns, and urgency claims must not be fabricated.
- If there is no real promotion schedule, use evergreen merchandising labels such as “Featured picks” or “Explore the collection”.

---

## 9. Commerce behavior

### 9.1 Cart model

```ts
export type CartItem = {
  productId: string;
  variantId?: string;
  quantity: number;
};

export type CartState = {
  items: CartItem[];
};
```

Implement:
- Add item.
- Increment/decrement quantity.
- Remove item.
- Clear cart.
- Calculate total unit count.
- Calculate subtotal from canonical fixture/variant prices.
- Calculate an explicitly demo shipping fee if shown.
- Calculate demo total.
- Persist cart to localStorage.
- Recover safely from invalid JSON, missing products, deleted variants, or unavailable products.

Rules:
- Quantity must be a positive integer.
- Set a sensible demo maximum (e.g. 10 units per line) and communicate it.
- Do not allow adding out-of-stock products.
- Cart item identity includes both product and variant.
- If a variant becomes invalid, remove the stale line safely and inform the user.
- Never trust totals persisted in localStorage; recalculate from source data.
- The header badge counts total units, not unique products.

### 9.2 Price calculation

- Store prices as integer EGP values (piasters are not needed for this demo).
- `subtotal = sum(unitPrice * quantity)`.
- Variant price = base price + variant price delta.
- Discount percentage = rounded `(oldPrice - currentPrice) / oldPrice * 100`.
- Only show a discount when `oldPrice > currentPrice > 0`.
- Never show a negative, zero-denominator, or inconsistent discount.
- Shipping and total must be derived by pure calculation functions.

### 9.3 Cart UX

Include:
- Product image, title, variant label, unit price.
- Quantity stepper with accessible labels.
- Remove action.
- Subtotal and demo shipping line.
- Continue shopping.
- Proceed to checkout.
- Empty cart state.

### 9.4 Mock checkout

Fields:
- Full name.
- Email.
- Phone number (validate format sensibly but do not send it anywhere).
- Governorate/city from a small sample list.
- Address line.
- Optional building/apartment details.
- Delivery option if multiple demo options are provided.
- Demo payment selection.

Payment options may include:
- “Cash on delivery — simulation”.
- “Card payment — demo only”.

Never ask for or store card details.

Validation:
- Required fields have labels and inline errors.
- Email format is checked.
- Phone field accepts common Egyptian formats without being overly restrictive.
- Error summary or first-invalid-field focus is provided.
- Submission is blocked if cart is empty.
- Form state is not persisted to localStorage.

On successful submission:
- Create a local demo order reference.
- Show a confirmation page.
- Clear cart only after successful local order creation.
- Clearly state: “This is a demo order. No real order was sent and no payment was processed.”
- Do not claim a real delivery date or fulfillment status.

---

## 10. Interaction contracts

Every visible interactive element must work.

Minimum requirements:
- Search input, clear action, submit.
- Category navigation.
- Mega menu open/close.
- Mobile navigation open/close.
- Product card navigation.
- Filter controls and clear-all.
- Sort selector.
- Active filter chip removal.
- Product gallery thumbnail selection.
- Variant selection.
- Quantity selection.
- Add-to-cart.
- Cart drawer/page navigation.
- Cart quantity changes.
- Cart line removal.
- Checkout validation.
- Demo order confirmation.
- Continue shopping.

Interaction quality:
- Use semantic links for navigation and buttons for actions.
- Avoid nested interactive elements.
- Provide visible hover, active, disabled, and focus states.
- Support keyboard operation.
- Provide toast/live-region feedback for cart actions.
- Close drawers/dialogs with Escape.
- Manage focus when opening and closing modal surfaces.
- Disable actions that cannot currently be performed and explain why.
- No decorative fake buttons.

---

## 11. Localization and Egyptian market conventions

- Use EGP consistently.
- Centralize currency formatting:

```ts
export const formatEGP = (amount: number) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0
  }).format(amount);
```

A separate Arabic formatter may be provided for Arabic locale.

- Support Arabic and English labels where feasible.
- If RTL is implemented, use `dir="rtl"` intentionally and CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`).
- Do not manually reverse icons that should remain direction-neutral.
- Sample delivery destinations may include Cairo, Giza, Alexandria, and other governorates, but must be labeled demo destinations.
- Do not imply actual service coverage, warranties, local seller verification, or delivery guarantees.
- Keep phone, address, and contact fields local to the demo flow; do not transmit them.

---

## 12. Responsive behavior and breakpoints

Use the existing project's breakpoint system if one exists. Otherwise, use these targets:

| Range | Layout target |
|---|---|
| 0–479px | Small mobile |
| 480–767px | Large mobile |
| 768–1023px | Tablet |
| 1024–1279px | Desktop |
| 1280px+ | Wide desktop |

Manually verify at:
- 360px.
- 390px.
- 768px.
- 1024px.
- 1440px.

Expected behavior:
- Product grid: 2 columns on mobile, 3 on tablet, 4 on desktop; use 5 only if card width remains comfortable.
- Filters: drawer on mobile, sidebar on desktop.
- Header: compact mobile hierarchy.
- Product detail: stacked on mobile, multi-column on desktop.
- Cart/checkout: single column on mobile, summary side panel on wide screens.
- No horizontal page overflow.
- No overlapping or clipped product titles.
- Tap targets approximately 44px high where practical.
- Hero copy remains legible after image crop.
- Navigation and dialogs remain usable at 200% zoom.

---

## 13. Accessibility, performance, and SEO

### Accessibility

Target WCAG 2.1 AA practices:
- Semantic landmarks and heading hierarchy.
- Keyboard-operable navigation, filters, dialogs, and cart.
- Visible focus indicators.
- Sufficient contrast.
- Labels and helpful descriptions for all form controls.
- Accessible names for icon-only buttons.
- Useful alt text.
- Do not communicate price, rating, stock, or discount using color alone.
- Respect `prefers-reduced-motion`.
- Manage dialog/drawer focus and Escape behavior.
- Announce cart updates and validation feedback through suitable live regions.

### Performance

- Use optimized, appropriately sized images.
- Lazy-load below-the-fold imagery.
- Reserve media dimensions to reduce layout shift.
- Avoid unnecessary rerenders and large dependencies.
- Use stable list keys.
- Use route-level code splitting if already supported or straightforward.
- Avoid autoplay media and excessive animation.
- Do not add expensive animation to product grids.

### SEO basics

- Unique page title and description where practical.
- Descriptive product URLs using slugs.
- Semantic product headings.
- Open Graph metadata where feasible.
- Do not fabricate structured data for real reviews, prices, availability, or seller claims.
- If structured data is added, ensure it matches visible demo data and does not imply real-world verified offers.

---

## 14. Error, loading, and empty states

Provide intentional states for:
- No search results.
- No products in category.
- No products match filters.
- Empty cart.
- Product slug not found.
- Invalid checkout form.
- Failed/missing product image.
- Invalid persisted cart data.
- Missing variant.
- Unexpected route error.

Use skeletons only when there is a real asynchronous loading state. Do not create fake delays.

Add an error boundary at an appropriate app level if supported by the project architecture.

---

## 15. Testing strategy

### 15.1 Unit tests

Test pure functions:
- EGP formatter.
- Discount percentage.
- Variant price.
- Search matching.
- Combined filters.
- Deterministic sorting.
- Cart subtotal and unit count.
- Shipping and total calculation.
- Fixture integrity validation.

### 15.2 Component tests

Where test setup exists, test:
- Product card navigation and add-to-cart separation.
- Filter selection and clear-all.
- Variant selector.
- Quantity stepper bounds.
- Cart empty and populated states.
- Checkout validation and demo success state.

### 15.3 End-to-end/manual scenarios

Verify:
1. Homepage renders without console errors.
2. Search finds products by title, brand, and keyword.
3. Category navigation opens the correct listing.
4. Multiple filters combine correctly.
5. Sorting works with active filters.
6. Clearing filters restores expected results.
7. Product card opens the correct detail route.
8. Gallery thumbnails change the main image.
9. Variant selection updates price and stock state.
10. Add-to-cart updates header unit count.
11. Cart quantity changes recalculate totals.
12. Removing the last item shows empty state.
13. Cart persists after refresh.
14. Invalid checkout fields show clear errors.
15. Empty cart cannot be checked out.
16. Valid demo checkout shows confirmation.
17. Confirmation clearly states no real order/payment occurred.
18. Mobile menu and filter drawer work with keyboard.
19. No horizontal overflow at 360px.
20. Missing image paths show fallback behavior.

### 15.4 Required command reporting

Run the commands that exist in the repository:
- Install (only if required).
- Lint.
- Typecheck.
- Unit tests.
- Production build.

Record exact command and actual result. If a script does not exist, report “not configured”; do not imply it passed.

---

## 16. Visual QA and acceptance criteria

The app is not complete merely because it compiles.

### 16.1 Visual checklist

- Header hierarchy is clear and consistent.
- Search is the dominant utility control.
- Main content aligns to one grid.
- Hero has a clear message and CTA.
- Product cards share consistent media and text geometry.
- Prices are easy to locate.
- Deal badges are not overused.
- Listing filters are discoverable.
- Product buy box is visually distinct.
- Cart summary is easy to scan.
- Mobile navigation is purpose-built, not a compressed desktop header.
- Typography and spacing are consistent.
- No broken assets, clipping, or accidental horizontal scrolling.

### 16.2 Measurable acceptance targets

These are proposed implementation targets and should be adapted to the actual reference evidence:

| Check | Acceptance target |
|---|---|
| Main content | Consistent centered container, max-width around 1440px |
| Desktop product grid | 4 columns at common desktop width |
| Tablet product grid | 3 columns where cards remain readable |
| Mobile product grid | 2 columns at 360–390px |
| Product media | Consistent aspect ratio across a grid |
| Essential text | 12px minimum |
| Tap targets | Approximately 44px high where practical |
| Page overflow | None at 360px viewport |
| Route completeness | All routes load directly and on refresh |
| Interactive controls | No visible inert controls |
| Mock data | At least 30 products, 7 categories, 8 brands, 3 sellers |
| Data integrity | No broken foreign keys or invalid prices |
| Cart persistence | Survives refresh and safely handles stale data |
| Checkout | Explicitly simulated; no payment data collected |

### 16.3 Definition of done

The task is complete only when:
- App runs using the documented command.
- Homepage, search, category, product, cart, checkout, and confirmation routes work.
- At least 30 coherent mock products cover 7 categories.
- Search, filters, sorting, variants, and cart behavior are functional.
- Cart persists safely.
- EGP formatting is consistent.
- Demo content and simulated checkout are clearly disclosed.
- All visible controls work.
- Responsive behavior is checked at target viewports.
- Accessibility basics are verified.
- Lint/typecheck/tests/build have been run where configured.
- Known limitations are documented.

---

## 17. Final report format

When implementation is complete, report:

### 1. Delivered
Summarize the implemented storefront and major features.

### 2. Design implementation
Explain how the reference patterns were translated into the original NileCart design. Distinguish observed reference facts from approximations.

### 3. Routes
List every implemented route.

### 4. Mock data
State actual product/category/brand/seller counts and fixture locations.

### 5. Functional behavior
Summarize search, filtering, sorting, variants, cart, persistence, and checkout.

### 6. Validation evidence
List commands executed and actual pass/fail/not-configured results. Include viewport checks performed.

### 7. Limitations
Explicitly state that catalog, prices, ratings, sellers, stock, delivery, and checkout are simulated unless a real backend has been connected.

Never describe the project as production-ready commerce unless it has real backend services, inventory, order management, security, and payment integration.
