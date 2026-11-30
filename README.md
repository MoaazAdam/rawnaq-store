# رَونق — Rawnaq | Bilingual E-Commerce Platform

A modern, full-stack **Arabic & English (`RTL / LTR`)** e-commerce platform built with **Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Prisma (PostgreSQL), and Cloudinary**, featuring **Google One Tap** customer authentication and a hardened admin dashboard with **2FA Email OTP**.

## 🌐 Live Demo

- **Storefront:** https://rawnaq-store.vercel.app
- **Admin Dashboard:** https://rawnaq-store.vercel.app/admin *(includes 1-click Demo Showcase credentials & on-screen 2FA OTP)*

---

## 📸 Screenshots

### Desktop View

**Storefront & Catalog**
![Storefront Desktop](docs/screenshots/storefront-desktop.png)

**Product Page (Colors, Sizes & Delivery Options)**
![Product Details Desktop](docs/screenshots/product-desktop.png)

**Admin Dashboard (`/admin`)**
![Admin Dashboard Desktop](docs/screenshots/admin-desktop.png)

### Mobile View

| Storefront (Hero & Categories) | Product Details |
| :---: | :---: |
| <img src="docs/screenshots/storefront-mobile.png" alt="Storefront Mobile" width="300" /> | <img src="docs/screenshots/product-mobile.png" alt="Product Mobile" width="300" /> |

---

## ✨ Key Features

### 🛍️ Storefront (Bilingual AR/EN & Google One Tap)
- **Instant Language & Direction Switching (`AR / EN`):** Seamless `RTL` (Arabic) and `LTR` (English) toggle persisted across Server and Client components.
- **Google One Tap Sign-In (`Google Identity Services`):** Non-intrusive corner prompt for 1-click sign-in with device Google accounts (with a built-in Demo Google Sign-In fallback when `GOOGLE_CLIENT_ID` is not set).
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

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL + Prisma ORM
- **Authentication:** Google Identity Services (One Tap / OAuth 2.0) + Custom HMAC-SHA256 `HttpOnly` Sessions & 2FA Email OTP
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
   Update `DATABASE_URL` (e.g., Neon PostgreSQL), `CLOUDINARY_*` credentials, and optionally `GOOGLE_CLIENT_ID` for live Google One Tap.

3. **Push schema & seed demo data:**
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. **Run development server & tests:**
   ```bash
   npm run dev
   npm test
   ```
