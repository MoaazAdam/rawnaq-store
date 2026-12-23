# Rawnaq storefront redesign implementation prompt

Implement the following frontend redesign in the current Next.js project. Work through the sequence in section 6. Preserve all existing commerce behavior. The visual direction is a warm, restrained editorial retail experience for fashion, Egyptian cotton bedding and footwear. Use real catalog imagery, generous spacing and clear purchase actions.

## 1. Environment & Hard Boundaries

The inspected workspace is E:\store-demo-2. The project uses Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, Lucide, Prisma and Node.js. Arabic and English share routes through the existing locale helpers. The storefront and admin have separate locale controls.

Change presentation, layout, responsive behavior, navigation and local UI state only. Retain server data fetching, metadata, canonical paths, structured data, server actions and existing event handlers. Preserve cart, checkout, payment, inventory, order, authentication, notification and wishlist behavior. Preserve existing product and translation data and all existing translation keys. New interface labels may be added in a separate bilingual UI copy module. Do not add backend endpoints or change schemas.

The following files are protected from edits. The same restriction applies to every other file under src/app/api, src/lib, src/middleware.ts and prisma, including future files in those locations. Preserve package manifests, environment files, tests and configuration unless the user separately authorizes changes. Preserve all existing data contracts.

- `src/lib/config.ts`
- `src/lib/constants.ts`
- `src/lib/coupons.ts`
- `src/lib/db.ts`
- `src/lib/i18n-server.ts`
- `src/lib/i18n.ts`
- `src/lib/inventory.ts`
- `src/lib/media.ts`
- `src/lib/notifications.ts`
- `src/lib/orders.ts`
- `src/lib/products.ts`
- `src/lib/saved-orders.ts`
- `src/lib/seo.ts`
- `src/lib/slug.ts`
- `src/lib/payments/index.ts`
- `src/lib/payments/paymob-adapter.ts`
- `src/lib/payments/sandbox-adapter.ts`
- `src/lib/payments/types.ts`
- `src/lib/security/audit.ts`
- `src/lib/security/auth.ts`
- `src/lib/security/customer-auth.ts`
- `src/lib/security/mailer.ts`
- `src/lib/security/rate-limit.ts`
- `src/lib/security/roles.ts`
- `src/lib/security/validation.ts`
- `src/lib/storage/cloudinary-adapter.ts`
- `src/lib/storage/index.ts`
- `src/lib/storage/local-adapter.ts`
- `src/lib/storage/types.ts`
- `src/lib/storage/validation.ts`
- `src/app/api/account/addresses/route.ts`
- `src/app/api/account/addresses/[id]/route.ts`
- `src/app/api/account/profile/route.ts`
- `src/app/api/admin/auth/login/route.ts`
- `src/app/api/admin/auth/logout/route.ts`
- `src/app/api/admin/auth/verify-otp/route.ts`
- `src/app/api/admin/branches/route.ts`
- `src/app/api/admin/branches/[id]/route.ts`
- `src/app/api/admin/coupons/route.ts`
- `src/app/api/admin/coupons/[id]/route.ts`
- `src/app/api/admin/messages/route.ts`
- `src/app/api/admin/messages/[id]/route.ts`
- `src/app/api/admin/orders/route.ts`
- `src/app/api/admin/orders/[id]/route.ts`
- `src/app/api/admin/products/route.ts`
- `src/app/api/admin/products/bulk/route.ts`
- `src/app/api/admin/products/[id]/route.ts`
- `src/app/api/admin/returns/route.ts`
- `src/app/api/admin/returns/[id]/route.ts`
- `src/app/api/admin/team/route.ts`
- `src/app/api/admin/team/[id]/route.ts`
- `src/app/api/admin/upload/route.ts`
- `src/app/api/auth/google/callback/route.ts`
- `src/app/api/auth/google/demo/route.ts`
- `src/app/api/auth/google/start/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/auth/me/route.ts`
- `src/app/api/branches/route.ts`
- `src/app/api/contact/route.ts`
- `src/app/api/coupons/validate/route.ts`
- `src/app/api/media/[...path]/route.ts`
- `src/app/api/notifications/route.ts`
- `src/app/api/orders/route.ts`
- `src/app/api/orders/manage/route.ts`
- `src/app/api/orders/my/route.ts`
- `src/app/api/orders/track/route.ts`
- `src/app/api/payments/paymob/webhook/route.ts`
- `src/app/api/payments/sandbox/complete/route.ts`
- `src/app/api/products/route.ts`
- `src/app/api/products/[slug]/route.ts`
- `src/app/api/returns/route.ts`
- `src/app/api/wishlist/route.ts`
- `src/app/api/wishlist/merge/route.ts`
- `prisma/schema.prisma`
- `prisma/seed.ts`
- `src/middleware.ts`
- `src/components/providers/AppProviders.tsx`
- `src/components/providers/WishlistProvider.tsx`

Truthfulness is mandatory. Never invent prices, discounts, reviews, ratings, stock counts, delivery promises, brand claims or product imagery. Show discount and availability only when supported by existing data and helpers. Use current configuration for service information. Retain demo labels where applicable. Do not hardcode the sample values in references. Omit unsupported sections or show a truthful empty state.

## 2. Complete File & Component Inventory Table

Actions apply to UI portions only. For server pages retain all data, metadata and routing behavior. Redirect and metadata-only files may remain unchanged when no visual adjustment is needed.

| Existing path | Action | Current role and target UX |
|---|---|---|
| `src/app/about/page.tsx` | Restructure | Brand story, existing values and branch directory → editorial story and readable branch list. |
| `src/app/admin/(protected)/audit-log/page.tsx` | Replace UI | Activity records → readable timestamp, actor and event table. |
| `src/app/admin/(protected)/branches/page.tsx` | Replace UI | Branch list and form → responsive branch rows and labelled editor. |
| `src/app/admin/(protected)/cancelled/page.tsx` | Replace UI | Cancelled order list → scoped order filters and status rows. |
| `src/app/admin/(protected)/coupons/page.tsx` | Replace UI | Coupon list and editor → readable conditions and form grouping. |
| `src/app/admin/(protected)/customers/page.tsx` | Replace UI | Customer directory → accessible responsive table. |
| `src/app/admin/(protected)/delivery/page.tsx` | Replace UI | Delivery order list → scoped order filters and status rows. |
| `src/app/admin/(protected)/messages/page.tsx` | Replace UI | Contact inbox → message preview, details and status controls. |
| `src/app/admin/(protected)/orders/[id]/invoice/page.tsx` | Restructure | Invoice → clear print layout and print action. |
| `src/app/admin/(protected)/products/page.tsx` | Replace UI | Inventory page → consistent page heading and manager. |
| `src/app/admin/(protected)/reservations/page.tsx` | Replace UI | Pickup orders → scoped order filters and status rows. |
| `src/app/admin/(protected)/returns/page.tsx` | Replace UI | Return requests → status, reason and existing actions. |
| `src/app/admin/(protected)/team/page.tsx` | Replace UI | Team list and editor → clear role labels and form grouping. |
| `src/app/admin/(protected)/layout.tsx` | Replace UI | Protected shell → preserve existing session boundary and render updated shell. |
| `src/app/admin/(protected)/page.tsx` | Restructure | Overview KPIs, charts and low-stock alerts → prioritized operational summary. |
| `src/app/admin/login/page.tsx` | Modify | Preserve session routing and pass existing props to updated login form. |
| `src/app/admin/layout.tsx` | Modify | Preserve admin metadata and wrapper. |
| `src/app/checkout/pay/[referenceCode]/page.tsx` | Replace UI | Sandbox payment presentation → explicit demo banner, reference, amount and paired outcome controls. |
| `src/app/checkout/layout.tsx` | Modify | Preserve checkout metadata and children; match shared page spacing if needed. |
| `src/app/checkout/page.tsx` | Restructure | Fulfillment, customer details, payment, coupon and totals → single clear form with persistent summary. |
| `src/app/collections/[department]/page.tsx` | Restructure | Department heading and catalog → breadcrumb, concise introduction, results and filters. |
| `src/app/contact/page.tsx` | Restructure | Contact form and branches → support introduction, form and branch contact details. |
| `src/app/orders/confirmation/[code]/page.tsx` | Modify | Preserve legacy redirect to orders confirmation. No visible UI. |
| `src/app/orders/layout.tsx` | Modify | Preserve metadata and route wrapper. |
| `src/app/orders/page.tsx` | Restructure | Orders, addresses and returns tabs → clear account workspace with status and request dialog. |
| `src/app/policies/privacy/page.tsx` | Replace UI | Readable privacy article with shared policy navigation. |
| `src/app/policies/returns/page.tsx` | Replace UI | Readable return conditions, request steps and orders link. |
| `src/app/policies/shipping/page.tsx` | Replace UI | Delivery facts and explanatory article → structured facts and text. |
| `src/app/policies/terms/page.tsx` | Replace UI | Readable terms article with shared policy navigation. |
| `src/app/products/[slug]/page.tsx` | Restructure | Product shell and related products → preserve canonical metadata and use a consistent related grid. |
| `src/app/track/page.tsx` | Modify | Preserve legacy redirect to orders. No visible UI. |
| `src/app/wishlist/page.tsx` | Replace UI | Saved products and empty/loading states → shared card grid and clear browse action. |
| `src/app/apple-icon.tsx` | Modify | Align generated icon with approved brand colors, retaining dimensions. |
| `src/app/icon.tsx` | Modify | Align generated icon with approved brand colors, retaining dimensions. |
| `src/app/layout.tsx` | Modify | Set font variables and shared document styling, retain locale, providers, metadata and cart mount. |
| `src/app/not-found.tsx` | Replace UI | Clear missing-page heading and link home. |
| `src/app/opengraph-image.tsx` | Modify | Align generated social image typography and palette, retain output dimensions. |
| `src/app/page.tsx` | Restructure | Split hero, department strip, catalog, FAQ and branch strip → editorial hero, departments, featured items, full catalog, service and FAQ. |
| `src/components/admin/AdminAnalyticsCharts.tsx` | Replace UI | Readable chart titles, axes, legends, tooltips and empty states. |
| `src/components/admin/AdminLoginForm.tsx` | Replace UI | Credential and one-time-code screens → focused labelled form with existing actions. |
| `src/components/admin/AdminShell.tsx` | Restructure | Role-filtered sidebar and mobile header → grouped logical sidebar and mobile navigation drawer. |
| `src/components/admin/ColorSwatchPicker.tsx` | Modify | Clear color name, swatch, selected and keyboard states. |
| `src/components/admin/ConfirmModal.tsx` | Replace UI | Accessible confirmation dialog with clear action hierarchy. |
| `src/components/admin/OrdersManager.tsx` | Replace UI | Filters, order cards, item details, history and confirmations → scannable order workspace. |
| `src/components/admin/PrintInvoiceButton.tsx` | Modify | Consistent print action, hidden in print output. |
| `src/components/admin/ProductFormModal.tsx` | Restructure | Product fields, size, pricing, uploads, colors and inventory matrix → labelled sections with persistent actions. |
| `src/components/admin/ProductsManager.tsx` | Replace UI | Search, department, table/cards and editing → responsive inventory workspace. |
| `src/components/cart/CartDrawer.tsx` | Replace UI | Cart items, quantities, subtotal and checkout → accessible end-side drawer. |
| `src/components/layout/GoogleLogo.tsx` | Modify | Keep recognizable logo and align size with sign-in control. |
| `src/components/layout/NotificationsBell.tsx` | Replace UI | Notification trigger, panel and unread toast → accessible anchored panel and restrained feedback. |
| `src/components/layout/StoreFooter.tsx` | Replace UI | Brand, departments, policies and branch information → grouped responsive footer. |
| `src/components/layout/StoreHeader.tsx` | Restructure | Brand, links, language, account, wishlist, notifications and cart → navigation, search and compact mobile menu. |
| `src/components/store/CatalogBrowser.tsx` | Restructure | Search, department/category, availability, sale, price and sort controls → result count, filter rail and mobile sheet. |
| `src/components/store/ContactForm.tsx` | Replace UI | Labelled contact form with inline error and success states. |
| `src/components/store/CopyOrderCodeButton.tsx` | Modify | Provide visible copied feedback and accessible label. |
| `src/components/store/HeroCollage.tsx` | Replace UI | Three equal-weight tiles → primary image with optional secondary editorial image and responsive crop. |
| `src/components/store/ProductCard.tsx` | Replace UI | Image, badges, wishlist, gallery controls and price → restrained image-led card with independent controls. |
| `src/components/store/ProductDetailClient.tsx` | Restructure | Gallery, variants, quantity, purchase, fulfillment, specifications and FAQs → two-column detail and mobile sticky purchase. |

Keep src/app/manifest.ts, src/app/robots.ts, src/app/sitemap.ts and src/app/llms.txt/route.ts unchanged. Preserve the protected provider and structured-data behavior. Add only the following reusable presentation files if needed, with these responsibilities.

| New path | Responsibility |
|---|---|
| src/components/layout/StoreSearch.tsx | Labelled search form using the existing catalog query |
| src/components/ui/OverlayDialog.tsx | Accessible modal and logical-side sheet presentation |
| src/components/ui/Price.tsx | Consistent display using existing currency and price helpers |
| src/components/ui/Breadcrumbs.tsx | Semantic localized breadcrumb presentation |
| src/components/store/SizeGuide.tsx | Guide dialog using available size labels and existing product information |
| src/components/store/storefront-copy.ts | Typed Arabic and English strings for new interface labels |
| src/components/store/PolicyArticle.tsx | Shared readable policy page layout |
| src/components/admin/AdminPageHeading.tsx | Consistent admin title and action layout |

If a new component adds no value, keep the equivalent presentation in the existing file. Do not create duplicate state stores. All new UI must consume existing data and callbacks.

## 3. Selected Tools & Winning References Table (ONLY USED TOOLS & WINNERS)

These are design references. Recreate only the specified patterns in the existing stack. Keep the project’s own data, routes and controls. No dependency installation is required for these patterns. Review applicable licenses before copying source.

| Tool or repository | Adaptation | Inspected reference | Store location |
|---|---|---|---|
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Adapt | [src/ui-ux-pro-max/data/typography.csv · Classic Elegant](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/data/typography.csv) | `src/app/page.tsx, src/app/layout.tsx` |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Small Detail | [src/ui-ux-pro-max/data/ux-guidelines.csv · Focus States, Modal Dialog Focus](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/data/ux-guidelines.csv) | `src/components/cart/CartDrawer.tsx, src/components/admin/ConfirmModal.tsx` |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Small Detail | [src/ui-ux-pro-max/data/motion.csv · Hover Micro-interaction, Subtle](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/data/motion.csv) | `src/app/globals.css` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Adapt | [src/ui/sections/editorial-hero/editorial-hero.tsx](https://github.com/saleor/storefront/blob/main/src/ui/sections/editorial-hero/editorial-hero.tsx) | `src/components/store/HeroCollage.tsx, src/app/page.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Adapt | [src/ui/components/nav/components/mega-menu-desktop.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/nav/components/mega-menu-desktop.tsx) | `src/components/layout/StoreHeader.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Small Detail | [src/ui/components/nav/components/search-bar.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/nav/components/search-bar.tsx) | `src/components/layout/StoreHeader.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Adapt | [src/ui/components/plp/filter-bar.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/plp/filter-bar.tsx) | `src/components/store/CatalogBrowser.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Small Detail | [src/ui/components/plp/product-card-with-quick-add.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/plp/product-card-with-quick-add.tsx) | `src/components/store/ProductCard.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Adapt | [src/ui/components/pdp/mosaic-gallery.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/pdp/mosaic-gallery.tsx) | `src/components/store/ProductDetailClient.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Adapt | [src/ui/components/cart/cart-drawer.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/cart/cart-drawer.tsx) | `src/components/cart/CartDrawer.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Small Detail | [src/checkout/components/shipping-address/address-selector.tsx](https://github.com/saleor/storefront/blob/main/src/checkout/components/shipping-address/address-selector.tsx) | `src/app/checkout/page.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Small Detail | [src/ui/components/account/account-nav.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/account/account-nav.tsx) | `src/app/orders/page.tsx` |
| [Saleor Storefront](https://github.com/saleor/storefront) | Small Detail | [src/ui/components/footer-menu-columns.tsx](https://github.com/saleor/storefront/blob/main/src/ui/components/footer-menu-columns.tsx) | `src/components/layout/StoreFooter.tsx` |
| [Vercel Commerce](https://github.com/medusajs/vercel-commerce) | Small Detail | [components/grid/tile.tsx](https://github.com/medusajs/vercel-commerce/blob/main/components/grid/tile.tsx) | `src/components/store/HeroCollage.tsx` |
| [Vercel Commerce](https://github.com/medusajs/vercel-commerce) | Small Detail | [components/product/variant-selector.tsx](https://github.com/medusajs/vercel-commerce/blob/main/components/product/variant-selector.tsx) | `src/components/store/ProductDetailClient.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Adapt | [public/examples/marketing/product-collections/4.html](https://github.com/markmead/hyperui/blob/main/public/examples/marketing/product-collections/4.html) | `src/components/store/CatalogBrowser.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Small Detail | [public/examples/marketing/product-cards/5.html](https://github.com/markmead/hyperui/blob/main/public/examples/marketing/product-cards/5.html) | `src/components/store/ProductCard.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Small Detail | [public/examples/marketing/faqs/2.html](https://github.com/markmead/hyperui/blob/main/public/examples/marketing/faqs/2.html) | `src/app/page.tsx, src/components/store/ProductDetailClient.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Adapt | [public/examples/marketing/contact-forms/5.html](https://github.com/markmead/hyperui/blob/main/public/examples/marketing/contact-forms/5.html) | `src/app/contact/page.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Small Detail | [public/examples/application/details-list/1.html](https://github.com/markmead/hyperui/blob/main/public/examples/application/details-list/1.html) | `src/app/checkout/page.tsx, src/app/orders/page.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Small Detail | [public/examples/application/steps/4.html](https://github.com/markmead/hyperui/blob/main/public/examples/application/steps/4.html) | `src/app/checkout/page.tsx` |
| [HyperUI](https://github.com/markmead/hyperui) | Adapt | [public/examples/marketing/footers/5.html](https://github.com/markmead/hyperui/blob/main/public/examples/marketing/footers/5.html) | `src/components/layout/StoreFooter.tsx` |
| [shadcn UI MCP](https://github.com/Jpisnice/shadcn-ui-mcp-server) | Small Detail | [get_component(sheet) · SheetContent](https://github.com/Jpisnice/shadcn-ui-mcp-server) | `src/components/cart/CartDrawer.tsx, src/components/store/CatalogBrowser.tsx` |
| [shadcn UI MCP](https://github.com/Jpisnice/shadcn-ui-mcp-server) | Small Detail | [get_component(dialog) · DialogContent](https://github.com/Jpisnice/shadcn-ui-mcp-server) | `src/components/admin/ConfirmModal.tsx, src/app/orders/page.tsx` |
| [shadcn UI MCP](https://github.com/Jpisnice/shadcn-ui-mcp-server) | Small Detail | [get_component(accordion) · AccordionTrigger](https://github.com/Jpisnice/shadcn-ui-mcp-server) | `src/components/store/ProductDetailClient.tsx` |
| [shadcn UI MCP](https://github.com/Jpisnice/shadcn-ui-mcp-server) | Small Detail | [get_component(radio-group) · RadioGroupItem](https://github.com/Jpisnice/shadcn-ui-mcp-server) | `src/app/checkout/page.tsx` |
| [shadcn UI MCP](https://github.com/Jpisnice/shadcn-ui-mcp-server) | Small Detail | [get_component(table) · TableHeader, TableHead](https://github.com/Jpisnice/shadcn-ui-mcp-server) | `src/components/admin/ProductsManager.tsx` |
| [Relivator](https://github.com/reliverse/relivator) | Small Detail | [src/ui/primitives/data-table/data-table-column-header.tsx](https://github.com/reliverse/relivator/blob/main/src/ui/primitives/data-table/data-table-column-header.tsx) | `src/components/admin/ProductsManager.tsx` |

## 4. Complete Design System Tokens Table

Define tokens in globals.css and expose them through the existing CSS variable names where needed. Use a single bronze brand accent. Keep status colors semantic and pair them with text or icons.

| Color token | Value | Use |
|---|---|---|
| --bg | #FAF8F4 | Main canvas |
| --bg-elevated | #FFFFFF | Cards, forms and overlays |
| --bg-subtle | #F0EBE3 | Image placeholders and secondary surfaces |
| --fg | #211E1A | Primary text and primary dark action |
| --fg-muted | #59554F | Secondary text |
| --border | #DCD4C8 | Hairlines and dividers |
| --accent | #765334 | Brand emphasis and primary CTA |
| --accent-fg | #FFFFFF | Text on accent |
| --accent-soft | #F0E5D7 | Selected backgrounds |
| --success | #276044 | Confirmed or available |
| --warning | #78500F | Attention or low stock when supplied |
| --danger | #9F3736 | Error, destructive and sale emphasis |
| --info | #365674 | Informational notices |
| --focus | #765334 | Focus outline with contrasting offset |

| Typography token | English | Arabic | Metrics |
|---|---|---|---|
| Display | Playfair Display 500, 600 | Amiri 400, 700 | 40–64px desktop, 32–40px mobile, line-height 1.15 English and 1.4 Arabic |
| Heading | Playfair Display 500, 600 | Amiri 400, 700 | 24–36px, line-height 1.25 English and 1.45 Arabic |
| Body | Inter 400, 500, 600, 700 | Cairo 400, 500, 600, 700 | 16px, line-height 1.6 English and 1.8 Arabic |
| Label | Inter 500, 600 | Cairo 500, 600 | 14px, line-height 1.5 English and 1.7 Arabic |
| Price | Inter 600 | Cairo 600 | 16–20px, tabular-nums, isolated currency where needed |

Set Arabic letter-spacing to 0 everywhere, including badges, navigation and uppercase-style labels. Use English display tracking of -0.02em and body tracking of 0. Avoid forced uppercase on Arabic. Load fonts through next/font with self-hosting, using supported weights. Remove the external font stylesheet in the root layout when replacing it. Use Latin subsets for English and the supported Arabic subsets for Arabic, with preload disabled where a subset is unavailable. Keep sensible serif and sans-serif system fallbacks. Apply language-specific font families to both the storefront and independently directed admin shell.

| Geometry or motion token | Value |
|---|---|
| Spacing scale | 4, 8, 12, 16, 24, 32, 48, 64, 96px |
| Page width | 1440px maximum, 16px mobile and 32–48px desktop inline padding |
| Section spacing | 48px mobile, 80px desktop |
| Control height | 44px minimum for primary touch controls |
| Radius | 4px image, 8px controls, 12px panels, 999px circular indicators |
| Product imagery | 4:5 card and primary gallery, object-cover for cards, contain when a product would be clipped |
| Hero imagery | 4:5 primary mobile, 5:4 desktop frame, 3:4 optional secondary |
| Grid | 2 columns mobile, 3 at 768px, 4 at 1200px |
| Motion | 150ms controls, 220ms image opacity or 1.02 scale, 280ms sheet |
| Easing | cubic-bezier(0.2, 0.7, 0.2, 1) |
| Reduced motion | Disable decorative transitions, smooth scrolling and animated entrances when requested |

Use CSS logical properties and Tailwind start/end, ms/me, ps/pe and text-start/text-end. Set dir from the existing locale. Use logical borders for panels. For an end-side sheet, enter from positive X in LTR and negative X in RTL. Mirror directional arrows and breadcrumb separators, keep nondirectional icons unchanged, and keep numbers, phone numbers, email addresses and order codes isolated with bdi or dir=ltr where appropriate. Gallery next follows reading order and keyboard arrow behavior follows the visible direction.

## 5. Page-by-Page & Section-by-Section Storefront Blueprint (ALL Sections Included)

### Shared layout and interaction rules

Use a warm canvas, light hairlines and restrained surfaces. Keep text readable on every background. Use one H1 per page. Every control needs a visible focus indicator, an accessible name and an appropriate disabled or loading state. Keep focus visible below sticky elements. Native buttons, links and form fields are preferred. For dialogs use a native modal dialog or equivalent accessible implementation with focus containment, Escape to close, scroll lock and focus restoration. Close overlays on navigation. Avoid simultaneous competing overlays.

### Header, mega-menu and search

1. A sticky 72px desktop header contains the Rawnaq wordmark at inline start, department navigation in the center and search, language, account/orders, wishlist, notifications and cart at inline end. At narrower desktop widths collapse secondary actions into an account menu before labels collide.
2. Department triggers open a compact mega-menu containing actual department links and the existing all-products link. Show on click and keyboard activation, allow hover only as a convenience, and close on Escape or outside click. Never invent subcategories.
3. Search opens a labelled popover on desktop and a full-width form in the mobile menu. Submit to the localized home route with the existing q parameter and #catalog anchor. Encode the query using URLSearchParams. Do not create a search backend. Preserve the active language.
4. Below 1024px show a 60px header with menu, wordmark, search and cart. The menu opens from inline start and contains department links, language, sign-in or sign-out, orders, wishlist and notifications. Keep existing auth and notification actions intact. Use logical spacing and mirrored drawer direction.

### Home

1. Editorial split hero with concise existing brand copy and one primary browse action leading to #catalog. Use hero-main.jpg as the primary image, with hero-bedding.jpg as an optional secondary image on wide screens. Keep hero-footwear.jpg available for the department showcase. Use the current asset paths under public/images/hero. Render meaningful localized alt text. On mobile show text first, then one image. Avoid auto-playing slides.
2. Department showcase using the actual DEPARTMENTS list and localized labels. Use image-led links to the existing collection routes. Select matching available product images from the supplied data when possible, otherwise use the existing neutral placeholder. Display no made-up collection counts. Use a 2-column mobile grid and up to 5 columns desktop.
3. Featured products from the existing product list, up to four available items in its existing order. Heading and view-all link lead to the full catalog. Hide this section when no eligible items exist. Avoid duplicating the full list in a second grid.
4. Full catalog at #catalog with search, filters, result count, sort and product grid. Preserve q and department initialization. Preserve the existing filtering and sorting semantics. Display clear-all and a useful empty state.
5. Compact service information from store configuration, followed by existing store FAQs in accessible disclosures and the branch/contact action. Preserve FAQ structured data and real content.
6. Shared footer.

### Collection and listing

1. Breadcrumb to home, department H1 and short existing description. Keep service facts concise.
2. Result count and sort on one row. On desktop use a 240px inline-start filter rail for category, availability, sale and price. On mobile use a labelled filter sheet with the same controls, a clear action and a close/show-results action. Apply existing client filtering immediately and keep selections when the sheet closes.
3. Show active filter chips with individual removal and clear-all. Keep department locked on collection routes. Preserve all existing sort choices. Price inputs have visible labels and validation for invalid ranges.
4. Product cards use a 4:5 image, localized name, category and real price. Show compare-at price and discount only when valid. Wishlist is a separate button outside the product link. Show actual color swatches when available and accessible names for them. Use a secondary image on pointer hover only if present, with keyboard-accessible image controls when needed. Never hide essential information on hover.
5. Empty results offer reset filters. Use stable skeleton proportions for loading and a neutral local placeholder for failed images.

### Product detail

1. Breadcrumb home, department and current product.
2. Desktop two-column layout with a 55% image gallery and 45% purchase panel. Gallery uses a 4:5 primary image, logical thumbnail rail and optional zoom dialog. Mobile uses a swipeable or button-controlled gallery with a visible image count. Preserve image order and localized alt text.
3. Purchase panel shows category, H1, actual price and valid compare-at price, description, color choices, size choices, size guide, quantity and Add to Cart plus wishlist. Use existing variant and price helpers. Selected options have text and visible state. Disable unavailable combinations based on existing data. Reset quantity when selection changes and respect existing maximums. Do not infer missing inventory.
4. Size guide opens a focus-managed dialog with existing size labels and any real measurements already available. If measurements are absent, show only the labels and an existing contact link for help. No fabricated size chart.
5. On mobile show a sticky purchase bar after the main purchase controls leave the viewport. Mirror the selected price and the same add action. Disable it for unavailable variants and reserve bottom space so it cannot cover content.
6. Fulfillment and return information from existing configuration and policy text, then specifications, product FAQs and related products. Use the existing related product query. Hide empty sections.

### Cart drawer

1. Open at inline end after the existing successful add callback or cart trigger. Desktop width 440px maximum, mobile full width. Header contains title, count and close.
2. Scrollable item list with 4:5 thumbnail, product link, selected size/color, quantity controls, line total and remove. Keep existing quantity and removal callbacks.
3. Fixed panel footer with actual subtotal, existing fulfillment note and checkout link. Empty state links to the catalog. Restore focus to the trigger when closed. Respect reduced motion.

### Checkout and payment

1. Checkout H1, return-to-cart action and concise section navigation for fulfillment, details and payment. Use a single form with visible sections. Do not introduce a new multi-step state machine.
2. Fulfillment choice uses existing pickup and delivery options. Show only the fields relevant to the selected method and preserve branch and area selections.
3. Customer details show existing sign-in and saved-address actions where available, labelled fields, notes and existing save-address option. Associate errors with fields and move focus to the first invalid field after failed submission.
4. Payment uses only existing enabled methods. Preserve submission, loading, error and success behavior. Avoid duplicate submissions.
5. Desktop sticky summary at inline end shows actual items, subtotal, existing coupon interaction, delivery fee and total. Mobile summary follows the form with a visible total and submit action. Preserve coupon errors and recalculation.
6. Payment sandbox route retains its demo disclosure, reference, amount and simulation controls. Orders confirmation redirect remains intact. Empty cart offers a browse action.

### Account, orders, wishlist and notifications

1. Orders page uses a clear title and the existing orders, addresses and returns tabs. Desktop tabs remain horizontal, mobile tabs scroll when needed. Preserve initial tab and existing sign-in behavior.
2. Orders show reference, date, actual status, items and totals, then existing available actions. Maintain edit, cancel, payment and return flows. The return/exchange dialog presents item, reason and replacement options only when applicable.
3. Addresses use labelled cards and the existing add/edit form. Returns list uses real status and reason. Preserve loading and empty states.
4. Wishlist uses the shared product grid and removal action. Empty state links to browsing. Keep existing wishlist storage and merge behavior.
5. Notification panel is anchored to its trigger, with readable unread states and existing actions. Toasts announce status politely and do not cover primary controls.
6. Legacy /track and /orders/confirmation/[code] redirects remain as implemented.

### Editorial, contact and policies

1. About page starts with brand story, then existing values and branch directory. Use a restrained text measure and real imagery only if available.
2. Contact page starts with support introduction, then labelled contact form and branch list with existing phone and WhatsApp links. Stack on mobile. Preserve submission and feedback.
3. Shipping, returns, privacy and terms share a readable article layout with title, policy navigation and existing content. Shipping highlights configured fees and zones. Returns retains the existing request instructions and orders link. Do not rewrite legal commitments.
4. Not-found page presents a clear heading and home link. Preserve generated icon and social image sizes while aligning their visual style.

### Admin and seller dashboard

1. Preserve the independent admin locale, role-based navigation visibility and existing session behavior. Desktop shell uses a 248px inline-start sidebar with grouped navigation. Mobile uses an accessible navigation sheet. Set the shell direction from admin locale without changing storefront locale.
2. Overview shows existing KPI cards, charts and low-stock alerts. Provide chart labels, accessible legends and readable empty states.
3. Products and inventory show search, department filter, existing actions and a responsive table. Product editor groups basic details, sizes, pricing, uploads, colors and per-variant inventory. Keep existing save and delete confirmations.
4. Pickup, delivery and cancelled orders use the existing OrdersManager with scoped filters, order details, history and confirmation dialogs. Invoice uses a print-friendly layout.
5. Returns show request status, reason and existing actions. Coupons show conditions and editor. Customers use a readable directory. Messages show preview, full message and status actions. Branches and team use labelled forms and existing actions. Audit log uses a legible timestamp and event table.
6. Login and one-time-code forms retain all existing actions. Use focused forms, visible labels, clear errors and loading states. No change to session or role logic.

## 6. Ordered Implementation Sequence & Final QA Checklist

Execute in this order

1. Design Tokens → globals.css and root font setup. Check both language directions.
2. Shared Layout/Nav → header, search, overlays, footer and notifications. Preserve all existing links.
3. Home → hero, departments, featured items, full catalog, service and FAQ.
4. Collection & Filters → responsive rail/sheet, chips, sorting and product cards.
5. PDP → gallery, variants, size guide, quantity, sticky purchase and related items.
6. Cart & Checkout → drawer, form, summary, sandbox payment and order workspace.
7. Admin → shell, login, overview, every management page, editors and invoice.
8. Interactive Polish → focus, hover, loading, empty, error, reduced motion and print.
9. QA → run available checks and report results and any remaining issues.

Verify at 360×800, 768×1024, 1280×800 and 1440×900 in English LTR and Arabic RTL. Check for overflow, Arabic shaping and spacing, mirrored arrows, correct drawer edge and focus restoration. Check keyboard navigation, Escape, visible focus, 4.5:1 normal text contrast, 3:1 relevant non-text controls and reduced-motion behavior. Inspect image crops and stable aspect ratios with missing and single-image products.

Exercise search, department navigation, category/price/availability/sale filters, every sort, filter reset, color/size selection, unavailable variants, quantity limits, wishlist, cart edits, checkout fulfillment and coupon states. Check existing payment sandbox outcomes only in the appropriate demo environment. Verify orders, addresses, returns, contact form, notification panel, admin navigation, forms, confirmations and print invoice with authorized test data. Check console errors and hydration warnings.

Run TypeScript checking without emitting files, the existing test suite and the project’s supported build checks when the environment permits. The package lint script references next lint, which may need separate verification with the installed Next.js version. Do not change dependencies or backend code to make a check pass. Record any pre-existing failures and distinguish them from redesign regressions. Review the final diff to confirm protected files and data remain unchanged.

