import type { Coupon } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface CouponValidationResult {
  valid: boolean;
  errorAr?: string;
  errorEn?: string;
  coupon?: {
    id: string;
    code: string;
    titleAr: string;
    titleEn: string;
    type: "PERCENTAGE" | "FIXED";
    value: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
  };
  discountAmount: number;
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (subtotal <= 0) return 0;
  let discount = 0;
  if (coupon.type === "PERCENTAGE") {
    discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscountAmount && coupon.maxDiscountAmount > 0) {
      discount = Math.min(discount, coupon.maxDiscountAmount);
    }
  } else {
    discount = Math.round(coupon.value);
  }
  return Math.max(0, Math.min(discount, subtotal));
}

export async function validateCouponForSubtotal(
  rawCode: string,
  subtotal: number,
  now = new Date()
): Promise<CouponValidationResult> {
  const code = normalizeCouponCode(rawCode);
  if (!code) {
    return {
      valid: false,
      errorAr: "يرجى إدخال كود الخصم",
      errorEn: "Please enter a promo code",
      discountAmount: 0,
    };
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive) {
    return {
      valid: false,
      errorAr: "كود الخصم غير صالح أو غير مفعل",
      errorEn: "Promo code is invalid or inactive",
      discountAmount: 0,
    };
  }

  if (coupon.startsAt && coupon.startsAt > now) {
    return {
      valid: false,
      errorAr: "كود الخصم لم يبدأ بعد",
      errorEn: "Promo code is not active yet",
      discountAmount: 0,
    };
  }

  if (coupon.expiresAt && coupon.expiresAt < now) {
    return {
      valid: false,
      errorAr: "انتهت صلاحية كود الخصم",
      errorEn: "Promo code has expired",
      discountAmount: 0,
    };
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      errorAr: "تم الوصول للحد الأقصى لاستخدام هذا الكود",
      errorEn: "Promo code usage limit has been reached",
      discountAmount: 0,
    };
  }

  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      errorAr: `الحد الأدنى للطلب لاستخدام هذا الكود هو ${coupon.minOrderAmount} ج.م`,
      errorEn: `Minimum order amount for this code is ${coupon.minOrderAmount} EGP`,
      discountAmount: 0,
    };
  }

  const discountAmount = computeCouponDiscount(coupon, subtotal);

  return {
    valid: true,
    discountAmount,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      titleAr: coupon.titleAr,
      titleEn: coupon.titleEn,
      type: coupon.type === "PERCENTAGE" ? "PERCENTAGE" : "FIXED",
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscountAmount: coupon.maxDiscountAmount,
    },
  };
}
