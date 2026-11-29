# رَونق — Rawnaq | Bilingual E-Commerce Platform

A modern, full-stack **Arabic & English (`RTL / LTR`)** e-commerce platform built with **Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Prisma (PostgreSQL), and Cloudinary**, featuring a hardened admin dashboard with **2FA Email OTP** and a **Demo Showcase Mode**.

---

## ✨ Key Features

### 🛍️ Storefront (Guest-Friendly, Bilingual AR/EN)
- **Instant Language & Direction Switching (`AR / EN`):** Seamless `RTL` (Arabic) and `LTR` (English) toggle persisted across Server and Client components.
- **Smart Catalog & Filtering:** Browse by department (Men, Women, Kids, Home & Bedding, Footwear), category chips, stock availability, and live search.
- **Interactive Product Pages:** Multi-image gallery, color swatches, dynamic sizing systems (`S–XXL`, numeric, custom dimensions), and per-size pricing.
- **Persistent Cart Drawer:** LocalStorage-backed cart with configurable per-item quantity limits.
- **Unified Checkout with Geofencing:** Supports free **In-Store Pickup** or **Local Delivery** with strict delivery-zone validation on both client and server.
- **Self-Service Order Tracking (`/track`):** Customers can track, modify, or cancel eligible orders using their reference code and phone number.

### 🔐 Admin Dashboard (`/admin`) & Security
- **Two-Factor Authentication (2FA Email OTP):**
  - Password verification (`bcryptjs`) + 6-digit HMAC-signed OTP (`timingSafeEqual`) stored in PostgreSQL with rate limiting and expiry.
  - **Demo Showcase Mode (`DEMO_MODE="true"`):** Allows reviewers and clients to test the full 2FA login flow with 1-click demo credentials and an on-screen generated OTP—without requiring personal SMTP credentials.
- **Full Product & Order Management:**
  - Create/edit products, toggle availability in one click, manage dynamic sizes/colors, and upload multiple images.
  - Separate workflows for **In-Store Reservations**, **Delivery Orders**, and **Cancelled Orders**.
- **Storage Abstraction Layer (`StorageAdapter`):**
  - Supports **Cloudinary** (cloud CDN with signed REST uploads & automatic cleanup on product delete) and **Local Storage** out of the box.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL + Prisma ORM
- **Media Storage:** Cloudinary / Local Adapter (`StorageAdapter`)
- **Validation & Security:** Zod, `bcryptjs`, HMAC-SHA256 sessions, `HttpOnly` cookies, DB-backed Rate Limiting, Same-Origin CSRF checks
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
   Update `DATABASE_URL` (e.g., Neon PostgreSQL) and `CLOUDINARY_*` credentials in `.env`.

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
