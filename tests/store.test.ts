import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createOrderSchema,
  isAllowedDeliveryArea,
  isValidEgyptianMobile,
  normalizePhone,
  productInputSchema,
  sanitizeText,
} from "../src/lib/security/validation";
import { CLIENT_MODIFIABLE_STATUSES } from "../src/lib/orders";
import { toEnglishSlugBase } from "../src/lib/slug";
import { createProductSlug, getProductUnitPrice } from "../src/lib/products";
import {
  generateSixDigitOtp,
  hashOtpCode,
  verifyOtpHash,
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "../src/lib/security/auth";
import { LocalStorageAdapter } from "../src/lib/storage/local-adapter";

describe("Geofencing & Order Validation", () => {
  it("accepts delivery within allowed zone (مدينة نصر) and rejects outside zones", () => {
    expect(isAllowedDeliveryArea("مدينة نصر", ["مدينة نصر"])).toBe(true);
    expect(isAllowedDeliveryArea("المعادي", ["مدينة نصر"])).toBe(false);

    const validDelivery = createOrderSchema.safeParse({
      orderType: "DELIVERY",
      customerName: "أحمد محمد",
      customerPhone: "01000000000",
      deliveryArea: "مدينة نصر",
      deliveryAddress: "شارع عباس العقاد - الدور الثالث",
      items: [
        {
          productId: "prod_1",
          selectedSize: "L",
          selectedColor: "أسود",
          quantity: 2,
        },
      ],
    });
    expect(validDelivery.success).toBe(true);

    const invalidDelivery = createOrderSchema.safeParse({
      orderType: "DELIVERY",
      customerName: "أحمد محمد",
      customerPhone: "01000000000",
      deliveryArea: "الإسكندرية",
      deliveryAddress: "شارع البحر وسط البلد",
      items: [
        {
          productId: "prod_1",
          selectedSize: "L",
          selectedColor: "أسود",
          quantity: 1,
        },
      ],
    });
    expect(invalidDelivery.success).toBe(false);
  });

  it("allows PICKUP orders without delivery address", () => {
    const validPickup = createOrderSchema.safeParse({
      orderType: "PICKUP",
      customerName: "محمود علي",
      customerPhone: "+201000000000",
      items: [
        {
          productId: "prod_1",
          selectedSize: "42",
          selectedColor: "بني",
          quantity: 1,
        },
      ],
    });
    expect(validPickup.success).toBe(true);
    if (validPickup.success) {
      expect(validPickup.data.customerPhone).toBe("01000000000");
    }
  });

  it("validates Egyptian mobile numbers and sanitizes XSS tags", () => {
    expect(isValidEgyptianMobile("01000000000")).toBe(true);
    expect(normalizePhone("+20 100 000 0000")).toBe("01000000000");
    expect(isValidEgyptianMobile("12345")).toBe(false);
    expect(sanitizeText("  <script>alert(1)</script>قميص  ")).toBe("scriptalert(1)/scriptقميص");
  });

  it("validates per-product maxOrderQuantity and client modifiable statuses", () => {
    const validProd = productInputSchema.safeParse({
      title: "قميص قطن مصري",
      description: "قميص عالي الجودة للارتداء اليومي",
      price: 500,
      department: "MEN",
      categoryType: "قميص",
      inStock: true,
      sizingType: "LETTERS",
      maxOrderQuantity: 12,
      sizes: ["L", "XL"],
      colors: [{ name: "أبيض", hex: "#FFFFFF" }],
      images: [{ url: "/api/media/products/1.jpg", alt: "صورة" }],
    });
    expect(validProd.success).toBe(true);
    if (validProd.success) {
      expect(validProd.data.maxOrderQuantity).toBe(12);
    }

    const tooHighProd = productInputSchema.safeParse({
      title: "قميص قطن مصري",
      description: "قميص عالي الجودة للارتداء اليومي",
      price: 500,
      department: "MEN",
      categoryType: "قميص",
      inStock: true,
      sizingType: "LETTERS",
      maxOrderQuantity: 99,
      sizes: ["L"],
      colors: [{ name: "أبيض", hex: "#FFFFFF" }],
      images: [{ url: "/api/media/products/1.jpg", alt: "صورة" }],
    });
    expect(tooHighProd.success).toBe(false);

    expect(CLIENT_MODIFIABLE_STATUSES.has("NEW")).toBe(true);
    expect(CLIENT_MODIFIABLE_STATUSES.has("READY_FOR_PICKUP")).toBe(true);
    expect(CLIENT_MODIFIABLE_STATUSES.has("PREPARING")).toBe(true);
    expect(CLIENT_MODIFIABLE_STATUSES.has("OUT_FOR_DELIVERY")).toBe(false);
    expect(CLIENT_MODIFIABLE_STATUSES.has("DELIVERED")).toBe(false);
    expect(CLIENT_MODIFIABLE_STATUSES.has("PICKED_UP")).toBe(false);
    expect(CLIENT_MODIFIABLE_STATUSES.has("CANCELLED")).toBe(false);
  });
});

describe("2FA OTP & Session Security", () => {
  it("generates 6-digit OTPs, hashes them securely, and verifies matching code only", () => {
    const code = generateSixDigitOtp();
    expect(code).toMatch(/^\d{6}$/);

    const hash = hashOtpCode("admin@example.com", code);
    expect(verifyOtpHash("admin@example.com", code, hash)).toBe(true);
    expect(verifyOtpHash("admin@example.com", "000000", hash)).toBe(
      code === "000000"
    );
    expect(verifyOtpHash("other@example.com", code, hash)).toBe(false);
  });

  it("signs and verifies admin session tokens only for allowed admin emails", () => {
    process.env.ADMIN_ALLOWED_EMAILS = "admin@example.com";
    const token = signAdminSessionToken({
      userId: "admin_1",
      email: "admin@example.com",
      name: "Admin",
      role: "SUPER_ADMIN",
    });
    const verified = verifyAdminSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe("admin@example.com");

    const tampered = token.slice(0, -2) + "xx";
    expect(verifyAdminSessionToken(tampered)).toBeNull();
  });
});

describe("LocalStorageAdapter Save & Hard Delete", () => {
  const testDir = "storage/test_uploads_vitest";
  const adapter = new LocalStorageAdapter(testDir, 1024 * 1024);

  beforeAll(async () => {
    await fs.rm(path.resolve(process.cwd(), testDir), { recursive: true, force: true });
  });

  afterAll(async () => {
    await fs.rm(path.resolve(process.cwd(), testDir), { recursive: true, force: true });
  });

  it("validates PNG magic bytes, saves locally, and deletes cleanly", async () => {
    const fakePng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
    ]);

    const saved = await adapter.saveImage(
      { buffer: fakePng, mimeType: "image/png", originalName: "test.png" },
      "products"
    );
    expect(saved.url).toMatch(/^\/api\/media\/products\/.+\.png$/);

    const diskPath = adapter.resolveDiskPath(saved.key)!;
    const stat = await fs.stat(diskPath);
    expect(stat.size).toBe(fakePng.length);

    await adapter.deleteByUrls([saved.url]);
    await expect(fs.stat(diskPath)).rejects.toThrow();
  });

  it("rejects spoofed non-image payloads", async () => {
    const fakeScript = Buffer.from("<html><script>alert(1)</script></html>");
    await expect(
      adapter.saveImage(
        { buffer: fakeScript, mimeType: "image/png", originalName: "evil.png" },
        "products"
      )
    ).rejects.toThrow();
  });

  it("transliterates Arabic product titles to English ASCII slugs", () => {
    expect(toEnglishSlugBase("عبايه خليجي")).toBe("abaya-khaliji");
    expect(toEnglishSlugBase("قميص قطن مصري")).toBe("shirt-cotton-msry");
    const fullSlug = createProductSlug("عبايه خليجي");
    expect(fullSlug).toBe("abaya-khaliji");
  });
});
