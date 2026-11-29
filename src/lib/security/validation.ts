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
  // Allow same-server curl/tests only in non-browser callers without Origin/Referer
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

export const productInputSchema = z.object({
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
  colors: z.array(colorSwatchSchema).max(15).default([]),
  images: z
    .array(
      z.object({
        url: z.string().min(1).max(500),
        alt: z.string().max(160).optional().default("").transform(sanitizeText),
      })
    )
    .min(1, "يجب إرفاق صورة واحدة على الأقل للمنتج")
    .max(10),
});

export const createOrderSchema = z
  .object({
    orderType: z.enum(["PICKUP", "DELIVERY"], {
      message: "نوع الطلب غير صالح",
    }),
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

export function isAllowedDeliveryArea(area: string, allowedAreas: string[]): boolean {
  const normalizedInput = sanitizeText(area).toLowerCase();
  return allowedAreas.some((allowed) => allowed.trim().toLowerCase() === normalizedInput);
}
