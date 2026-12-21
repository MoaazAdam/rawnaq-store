import { describe, expect, it } from "vitest";
import { computeCouponDiscount, normalizeCouponCode } from "@/lib/coupons";
import { getDiscountPercent } from "@/lib/inventory";
import { hasAdminRole, normalizeAdminRole, signAdminSessionToken, verifyAdminSessionToken } from "@/lib/security/auth";
import { getActivePaymentMode, isPaymobConfigured } from "@/lib/config";
import { verifyPaymobHmac } from "@/lib/payments/paymob-adapter";

describe("Upgraded Rawnaq core logic", () => {
  it("normalizes and computes percentage & fixed coupon discounts safely", () => {
    expect(normalizeCouponCode("  rawnaq10  ")).toBe("RAWNAQ10");

    const pct = computeCouponDiscount(
      {
        id: "c1",
        code: "RAWNAQ10",
        titleAr: "",
        titleEn: "",
        type: "PERCENTAGE",
        value: 10,
        minOrderAmount: 500,
        maxDiscountAmount: 150,
        usageLimit: null,
        usedCount: 0,
        startsAt: null,
        expiresAt: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      2000
    );
    expect(pct).toBe(150);

    const fixed = computeCouponDiscount(
      {
        id: "c2",
        code: "SAVE150",
        titleAr: "",
        titleEn: "",
        type: "FIXED",
        value: 150,
        minOrderAmount: 0,
        maxDiscountAmount: null,
        usageLimit: null,
        usedCount: 0,
        startsAt: null,
        expiresAt: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      100
    );
    expect(fixed).toBe(100);
  });

  it("computes compareAtPrice discount percentages accurately", () => {
    expect(getDiscountPercent(420, 540)).toBe(22);
    expect(getDiscountPercent(500, 500)).toBe(0);
    expect(getDiscountPercent(500, null)).toBe(0);
  });

  it("defaults safely to sandbox payment mode with zero merchant keys", () => {
    expect(isPaymobConfigured()).toBe(false);
    expect(getActivePaymentMode()).toBe("sandbox");
    expect(verifyPaymobHmac("abc", "deadbeef")).toBe(false);
  });

  it("signs and verifies 3-role admin session tokens accurately", () => {
    expect(normalizeAdminRole("ORDER_MANAGER")).toBe("ORDER_MANAGER");
    expect(normalizeAdminRole("INVALID")).toBe("SUPER_ADMIN");

    const token = signAdminSessionToken({
      userId: "u1",
      email: "orders-admin@rawnaq-store.com",
      name: "Order Manager",
      role: "ORDER_MANAGER",
    });
    const verified = verifyAdminSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.role).toBe("ORDER_MANAGER");
    expect(hasAdminRole(verified!, ["SUPER_ADMIN", "ORDER_MANAGER"])).toBe(true);
    expect(hasAdminRole(verified!, ["SUPER_ADMIN"])).toBe(false);
  });
});
