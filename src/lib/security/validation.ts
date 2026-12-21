import { z } from "zod";
import { DEPARTMENTS, SIZING_SYSTEMS } from "@/lib/constants";
import { getPublicStoreConfig, getServerSecurityConfig } from "@/lib/config";

const departmentKeys = DEPARTMENTS.map((d) => d.key) as [string, ...string[]];
const sizingKeys = SIZING_SYSTEMS.map((s) => s.key) as [string, ...string[]];

/**
 * Strips potentially dangerous HTML angle brackets & trims whitespace
 * to prevent stored XSS alongside React escaping and strict CSP.
 */
export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export function sanitizeMultilineText(value: string): string {
  return value
    .replace(/[<>]/g, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

/**
 * Normalizes Egyptian mobile numbers and validates 11-digit 01[0125]XXXXXXXX format.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("20") && digits.length === 12) {
    return "0" + digits.slice(2);
  }
  return digits;
}

export function isValidEgyptianMobile(raw: string): boolean {
  const normalized = normalizePhone(raw);
  return /^01[0125]\d{8}$/.test(normalized);
}

/**
 * Verifies same-origin for state-changing requests (CSRF defense-in-depth).
 */
export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");
  const { appUrl } = getServerSecurityConfig();

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(appUrl).origin);
  } catch {
    // ignore malformed APP_URL
  }
  if (host) {
    allowedOrigins.add(`http://${host}`);
    allowedOrigins.add(`https://${host}`);
  }

  if (origin) {
    return allowedOrigins.has(origin);
  }
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return true;
}

export const colorSwatchSchema = z.object({
  name: z.string().min(1, "اسم اللون مطلوب").max(40).transform(sanitizeText),
  hex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "كود اللون يجب أن يكون بصيغة Hex مثل #1F2937")
    .optional()
    .or(z.literal("")),
  imageUrl: z.string().max(500).optional(),
});

export const variantInputSchema = z.object({
  size: z.string().max(40).transform(sanitizeText).default(""),
  color: z.string().max(40).transform(sanitizeText).default(""),
  sku: z.string().max(60).optional().nullable().transform((v) => (v ? sanitizeText(v) : null)),
  stockQuantity: z.coerce.number().int().min(0).max(100000).default(10),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000).default(3),
});

export const productInputSchema = z
  .object({
    title: z.string().min(3, "اسم المنتج قصير جداً").max(140).transform(sanitizeText),
    description: z
      .string()
      .min(10, "وصف المنتج يجب أن لا يقل عن 10 أحرف")
      .max(2500)
      .transform(sanitizeMultilineText),
    price: z.coerce
      .number({ invalid_type_error: "السعر يجب أن يكون رقماً صحيحاً" })
      .int("السعر يجب أن يكون رقماً صحيحاً")
      .min(1, "السعر يجب أن يكون أكبر من صفر")
      .max(500000, "السعر مرتفع جداً"),
    compareAtPrice: z.coerce
      .number()
      .int()
      .min(1)
      .max(500000)
      .optional()
      .nullable()
      .transform((v) => (typeof v === "number" && v > 0 ? v : null)),
    department: z.enum(departmentKeys, { message: "القسم غير صالح" }),
    categoryType: z.string().min(2, "نوع المنتج مطلوب").max(60).transform(sanitizeText),
    inStock: z.boolean().default(true),
    sizingType: z.enum(sizingKeys, { message: "نظام المقاسات غير صالح" }),
    maxOrderQuantity: z.coerce
      .number({ invalid_type_error: "الحد الأقصى للطلب يجب أن يكون رقماً" })
      .int("الحد الأقصى للطلب يجب أن يكون رقماً صحيحاً")
      .min(1, "الحد الأقصى للطلب يجب أن يكون 1 على الأقل")
      .max(50, "الحد الأقصى للطلب لا يتجاوز 50 قطعة")
      .default(5),
    sizes: z
      .array(z.string().min(1).max(40).transform(sanitizeText))
      .max(25)
      .default([]),
    sizePrices: z
      .record(
        z.string().min(1).max(40),
        z.coerce
          .number({ invalid_type_error: "السعر يجب أن يكون رقماً صحيحاً" })
          .int("السعر يجب أن يكون رقماً صحيحاً")
          .min(1, "السعر يجب أن يكون أكبر من صفر")
          .max(500000, "السعر مرتفع جداً")
      )
      .optional()
      .default({}),
    sizeCompareAtPrices: z
      .record(
        z.string().min(1).max(40),
        z.coerce.number().int().min(1).max(500000)
      )
      .optional()
      .default({}),
    colors: z.array(colorSwatchSchema).max(15).default([]),
    variants: z.array(variantInputSchema).max(200).optional().default([]),
    images: z
      .array(
        z.object({
          url: z.string().min(1).max(500),
          alt: z.string().max(160).optional().default("").transform(sanitizeText),
        })
      )
      .min(1, "يجب إرفاق صورة واحدة على الأقل للمنتج")
      .max(10),
  })
  .superRefine((data, ctx) => {
    if (data.compareAtPrice !== null && data.compareAtPrice !== undefined && data.compareAtPrice <= data.price) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPrice"],
        message: "السعر قبل الخصم يجب أن يكون أكبر من السعر الحالي",
      });
    }
  });

export const createOrderSchema = z
  .object({
    orderType: z.enum(["PICKUP", "DELIVERY"], {
      message: "نوع الطلب غير صالح",
    }),
    paymentMethod: z.enum(["COD", "PAYMOB_CARD", "APPLE_PAY"]).default("COD"),
    pickupBranchId: z.string().max(80).optional().nullable(),
    couponCode: z.string().max(40).optional().nullable(),
    saveAddress: z.boolean().optional().default(false),
    addressLabel: z.string().max(40).optional().nullable(),
    customerName: z
      .string()
      .min(3, "الاسم الكامل مطلوب (3 أحرف على الأقل)")
      .max(100)
      .transform(sanitizeText),
    customerPhone: z
      .string()
      .transform(normalizePhone)
      .refine((v) => /^01[0125]\d{8}$/.test(v), {
        message: "يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقماً (يبدأ بـ 010 أو 011 أو 012 أو 015)",
      }),
    deliveryArea: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v ? sanitizeText(v) : null)),
    deliveryAddress: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v ? sanitizeText(v) : null)),
    notes: z
      .string()
      .max(400)
      .optional()
      .nullable()
      .transform((v) => (v ? sanitizeMultilineText(v) : null)),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          selectedSize: z.string().max(40).transform(sanitizeText).default(""),
          selectedColor: z.string().max(40).transform(sanitizeText).default(""),
          quantity: z.coerce.number().int().min(1),
        })
      )
      .min(1, "سلة المشتريات فارغة")
      .max(30, "عدد المنتجات في الطلب الواحد كبير جداً"),
  })
  .superRefine((data, ctx) => {
    const cfg = getPublicStoreConfig();
    if (data.orderType === "DELIVERY") {
      if (!data.deliveryArea) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryArea"],
          message: "يرجى اختيار منطقة التوصيل",
        });
      } else if (!isAllowedDeliveryArea(data.deliveryArea, cfg.allowedDeliveryAreas)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryArea"],
          message: `عذراً، خدمة التوصيل متاحة حالياً فقط داخل: ${cfg.allowedDeliveryAreas.join("، ")}`,
        });
      }

      if (!data.deliveryAddress || data.deliveryAddress.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryAddress"],
          message: "يرجى إدخال العنوان التفصيلي للتوصيل (8 أحرف على الأقل)",
        });
      }
    }
  });

export const contactMessageSchema = z.object({
  name: z.string().min(2, "الاسم مطلوب").max(100).transform(sanitizeText),
  email: z
    .string()
    .email("البريد الإلكتروني غير صالح")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim().toLowerCase() : null)),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => /^01[0125]\d{8}$/.test(v), {
      message: "يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقماً",
    }),
  subject: z.string().min(3, "الموضوع مطلوب").max(140).transform(sanitizeText),
  message: z.string().min(10, "الرسالة يجب أن تكون 10 أحرف على الأقل").max(2000).transform(sanitizeMultilineText),
});

export const customerAddressSchema = z.object({
  label: z.string().min(1, "تسمية العنوان مطلوبة").max(40).transform(sanitizeText),
  recipientName: z.string().min(2, "اسم المستلم مطلوب").max(100).transform(sanitizeText),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => /^01[0125]\d{8}$/.test(v), {
      message: "يرجى إدخال رقم موبايل مصري صحيح",
    }),
  area: z.string().min(2, "المنطقة مطلوبة").max(80).transform(sanitizeText),
  streetAddress: z.string().min(6, "العنوان التفصيلي مطلوب").max(300).transform(sanitizeText),
  notes: z.string().max(300).optional().nullable().transform((v) => (v ? sanitizeMultilineText(v) : null)),
  isDefault: z.boolean().optional().default(false),
});

export const couponInputSchema = z.object({
  code: z
    .string()
    .min(3, "كود الكوبون قصير جداً")
    .max(32)
    .transform((v) => v.trim().toUpperCase().replace(/\s+/g, "")),
  titleAr: z.string().min(2).max(100).transform(sanitizeText),
  titleEn: z.string().min(2).max(100).transform(sanitizeText),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.coerce.number().int().min(1).max(100000),
  minOrderAmount: z.coerce.number().int().min(0).max(500000).default(0),
  maxDiscountAmount: z.coerce.number().int().min(1).max(100000).optional().nullable(),
  usageLimit: z.coerce.number().int().min(1).max(1000000).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const branchInputSchema = z.object({
  nameAr: z.string().min(2).max(100).transform(sanitizeText),
  nameEn: z.string().min(2).max(100).transform(sanitizeText),
  addressAr: z.string().min(4).max(200).transform(sanitizeText),
  addressEn: z.string().min(4).max(200).transform(sanitizeText),
  cityAr: z.string().min(2).max(80).transform(sanitizeText),
  cityEn: z.string().min(2).max(80).transform(sanitizeText),
  descriptionAr: z.string().max(400).optional().nullable().transform((v) => (v ? sanitizeMultilineText(v) : null)),
  descriptionEn: z.string().max(400).optional().nullable().transform((v) => (v ? sanitizeMultilineText(v) : null)),
  bookingPhone: z.string().min(6).max(30).transform(sanitizeText),
  whatsappPhone: z.string().max(30).optional().nullable().transform((v) => (v ? sanitizeText(v) : null)),
  hoursAr: z.string().min(2).max(120).transform(sanitizeText),
  hoursEn: z.string().min(2).max(120).transform(sanitizeText),
  isPickupPoint: z.boolean().default(true),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const reviewInputSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, "اكتب تعليقاً قصيراً لا يقل عن 5 أحرف").max(1000).transform(sanitizeMultilineText),
});

export const returnRequestInputSchema = z.object({
  orderId: z.string().min(1),
  type: z.enum(["RETURN", "EXCHANGE"]),
  reason: z.string().min(5, "يرجى توضيح سبب الطلب").max(600).transform(sanitizeMultilineText),
  items: z
    .array(
      z.object({
        orderItemId: z.string().min(1),
        productId: z.string().optional().nullable(),
        title: z.string().min(1).max(160),
        quantity: z.coerce.number().int().min(1).max(20),
        currentSize: z.string().max(40).default(""),
        currentColor: z.string().max(40).default(""),
        replacementSize: z.string().max(40).optional().default(""),
        replacementColor: z.string().max(40).optional().default(""),
      })
    )
    .min(1, "اختر منتجاً واحداً على الأقل"),
});

export function isAllowedDeliveryArea(area: string, allowedAreas: string[]): boolean {
  const normalizedInput = sanitizeText(area).toLowerCase();
  return allowedAreas.some((allowed) => allowed.trim().toLowerCase() === normalizedInput);
}
