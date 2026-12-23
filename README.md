# رَونق — Rawnaq | Bilingual E-Commerce Platform

A modern, full-stack **Arabic & English (`RTL / LTR`)** e-commerce platform built with **Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Prisma (PostgreSQL), and Cloudinary**, featuring **Google Auth** customer authentication and a hardened admin dashboard with **2FA Email OTP**.

## 🌐 Live Demo

- **Storefront:** https://rawnaq-store.vercel.app
- **Admin Dashboard:** https://rawnaq-store.vercel.app/admin *(includes 1-click Demo Showcase credentials & on-screen 2FA OTP)*

---

## 📸 Screenshots

The storefront uses a warm ivory palette, a three image editorial Hero on desktop, and a landscape fashion image on mobile.

### Desktop View

| Storefront | Catalog | Product Details |
| :---: | :---: | :---: |
| ![Storefront Desktop](docs/screenshots/storefront-home-desktop.png) | ![Catalog Desktop](docs/screenshots/catalog-desktop.png) | ![Product Details Desktop](docs/screenshots/product-detail-desktop.png) |

### Admin View

| Login | Overview | Products |
| :---: | :---: | :---: |
| ![Admin Login](docs/screenshots/admin-login.png) | ![Admin Overview](docs/screenshots/admin-overview.png) | ![Admin Products](docs/screenshots/admin-products.png) |

### Mobile View

| Storefront | Catalog | Product Details |
| :---: | :---: | :---: |
| <img src="docs/screenshots/storefront-home-mobile.png" alt="Storefront Mobile" width="220" /> | <img src="docs/screenshots/catalog-mobile.png" alt="Catalog Mobile" width="220" /> | <img src="docs/screenshots/product-detail-mobile.png" alt="Product Details Mobile" width="220" /> |

---

## ✨ Key Features

### 🛍️ Storefront (Bilingual AR/EN & Google Auth)
- **Instant Language & Direction Switching (`AR / EN`):** Seamless `RTL` (Arabic) and `LTR` (English) toggle persisted across Server and Client components.
- **Google Auth Sign-In (`OAuth 2.0`):** Header and checkout Google sign-in redirecting to Google's account selection screen (with a built-in Demo Google Sign-In fallback when `GOOGLE_CLIENT_ID` is not set).
- **Account-Linked Orders (`/orders`):** Customers browse and build their cart freely as guests, sign in with Google at checkout, and view, edit (size/color/quantity), or cancel eligible orders directly from their account—no reference codes needed.
- **Smart Catalog & Filtering:** Browse by department (Men, Women, Kids, Home & Bedding, Footwear), category chips, stock availability, and live search.
- **Interactive Product Pages:** Multi-image gallery, color swatches, dynamic sizing systems (`S–XXL`, numeric, custom dimensions), and per-size pricing.
- **Persistent Cart Drawer:** LocalStorage-backed cart with configurable per-item quantity limits.
- **Unified Checkout with Geofencing:** Supports free **In-Store Pickup** or **Local Delivery** with strict delivery-zone validation on both client and server.

### 🔐 Admin Dashboard (`/admin`) & Security
- **Independent Admin Language (`AR / EN`):** Dedicated `RTL / LTR` switcher for the admin portal, completely independent of the storefront language.
- **Two-Factor Authentication (2FA Email OTP):**
  - Password verification (`bcryptjs`) + 6-digit HMAC-signed OTP (`timingSafeEqual`) stored in PostgreSQL with rate limiting and expiry.
  - **Demo Showcase Mode (`DEMO_MODE="true"`):** Allows reviewers and clients to test the full 2FA login flow with 1-click demo credentials and an on-screen generated OTP—without requiring personal SMTP credentials.
- **Full Product & Order Management:**
  - Create/edit products, toggle availability in one click, manage dynamic sizes/colors, and upload multiple images.
  - Separate workflows for **In-Store Reservations**, **Delivery Orders**, and **Cancelled Orders**.
  - **Customer Edit History:** Orders modified by customers display an `Edited` badge along with a timestamped history of size, color, and quantity changes.
- **Storage Abstraction Layer (`StorageAdapter`):**
  - Supports **Cloudinary** (cloud CDN with signed REST uploads & automatic cleanup on product delete) and **Local Storage** out of the box.

### 🆕 Latest Additions

- **Storefront redesign:** Responsive navigation, an editorial homepage, updated catalog and product layouts, and clearer cart and checkout screens in Arabic and English.
- **Admin design:** Updated navigation, tables, forms, and layouts for smaller screens.
- **Hero images:** Separate desktop and mobile fashion images alongside bedding and footwear images in `public/images/hero/`.
- **Customer:** wishlist, saved addresses and profile, returns, coupons at checkout, notifications, and About, Contact and policy pages.
- **Admin:** analytics charts, coupons, branches, customers, messages, returns, team roles, audit log, bulk product actions, and printable invoices.
- **Payments:** adapter layer with a sandbox provider and a Paymob adapter with a webhook endpoint.
- **Images:** product images are hosted on Cloudinary; the static hero images live in `public/images/hero/`.

### 🔍 SEO, GEO & Bilingual Routing
- **Deterministic Locale URLs (`src/middleware.ts`):** Arabic (`ar`) serves at canonical root paths (`/`, `/products/[slug]`, `/collections/[department]`), English (`en`) serves under `/en/...`, and `/ar/...` redirects (`308`) to unprefixed canonical URLs.
- **Department Collection Pages (`/collections/[department]`):** Dedicated indexable pages for `men`, `women`, `kids`, `furnishings`, and `footwear` with localized metadata, `hreflang` alternates (`ar-EG`, `ar`, `en`, `x-default`), and `CollectionPage` / `ItemList` JSON-LD.
- **Structured Data (`src/lib/seo.ts`, `src/components/seo/JsonLd.tsx`):** Dynamic JSON-LD schemas for `Organization` / `ClothingStore`, `WebSite`, `Product` (with `Offer`, pricing, and stock status), `BreadcrumbList`, and `FAQPage`.
- **Crawling, PWA & AI-Search Discovery:**
  - Dynamic `/sitemap.xml` (`src/app/sitemap.ts`) with bilingual alternates and product images.
  - Dynamic `/robots.txt` (`src/app/robots.ts`) allowing public storefront/media routes for search & AI crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `Google-Extended`, `ClaudeBot`, `Applebot-Extended`) while disallowing `/admin`, `/checkout`, `/orders`, `/track`, and private APIs.
  - Dynamic `/llms.txt` (`src/app/llms.txt/route.ts`) exposing store facts, delivery zones, policies, departments, and live catalog items.
  - Dynamic PWA `manifest.webmanifest`, `icon`, `apple-icon`, `opengraph-image`, `noindex` layouts on private routes (`/admin`, `/checkout`, `/orders`), and Google Search Console verification (`public/google0bbee7bad0aed7d0.html`).

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL + Prisma ORM
- **Authentication:** Google Auth (OAuth 2.0) + Custom HMAC-SHA256 `HttpOnly` Sessions & 2FA Email OTP
- **Media Storage:** Cloudinary / Local Adapter (`StorageAdapter`)
- **Validation & Security:** Zod, `bcryptjs`, DB-backed Rate Limiting, Same-Origin CSRF checks
- **Testing:** Vitest

---

## 🚀 Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` (e.g., Neon PostgreSQL), `CLOUDINARY_*` credentials, and optionally `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` for live Google Auth.

3. **Push schema & seed demo data:**
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. **Run development server & tests:**
   ```bash
   npm run dev
   npm test       # Runs Vitest suite (including tests/seo.test.ts)
   ```
