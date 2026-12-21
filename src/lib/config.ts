export interface PublicStoreConfig {
  storeName: string;
  shortName: string;
  whatsapp: string;
  whatsappUrl: string;
  facebookUrl: string;
  address: string;
  hours: string;
  currencyLabel: string;
  maxItemQuantity: number;
  deliveryFeeEgp: number;
  allowedDeliveryAreas: string[];
  demoMode: boolean;
}

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(/[,،\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatWhatsAppUrl(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "https://wa.me/";
  // Convert Egyptian local mobile (01XXXXXXXXX) to international 201XXXXXXXXX
  if (digits.startsWith("01") && digits.length === 11) {
    return `https://wa.me/2${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export function getPublicStoreConfig(): PublicStoreConfig {
  const whatsapp = (process.env.STORE_WHATSAPP || "01000000000").trim();
  const maxQty = Number.parseInt(process.env.MAX_ITEM_QUANTITY || "5", 10);
  const deliveryFee = Number.parseInt(process.env.DELIVERY_FEE_EGP || "35", 10);
  const allowedAreas = parseList(
    process.env.ALLOWED_DELIVERY_AREAS || "مدينة نصر، مصر الجديدة، التجمع الخامس"
  );

  return {
    storeName: (process.env.STORE_NAME || "رَونق — Rawnaq").trim(),
    shortName: (process.env.STORE_SHORT_NAME || "رَونق").trim(),
    whatsapp,
    whatsappUrl: formatWhatsAppUrl(whatsapp),
    facebookUrl: (process.env.STORE_FACEBOOK_URL || "https://www.facebook.com").trim(),
    address: (
      process.env.STORE_ADDRESS ||
      "القاهرة — مدينة نصر — شارع التسوق الرئيسي (فرع عرض تجريبي)"
    ).trim(),
    hours: (process.env.STORE_HOURS || "يومياً من 10 صباحاً حتى 11 مساءً").trim(),
    currencyLabel: (process.env.CURRENCY_LABEL || "ج.م").trim(),
    maxItemQuantity: Number.isFinite(maxQty) && maxQty >= 1 ? maxQty : 5,
    deliveryFeeEgp: Number.isFinite(deliveryFee) && deliveryFee >= 0 ? deliveryFee : 35,
    allowedDeliveryAreas:
      allowedAreas.length > 0 ? allowedAreas : ["مدينة نصر", "مصر الجديدة", "التجمع الخامس"],
    demoMode: process.env.DEMO_MODE !== "false",
  };
}

export function getServerSecurityConfig() {
  const allowedAdminEmails = parseList(process.env.ADMIN_ALLOWED_EMAILS).map((e) =>
    e.toLowerCase()
  );

  return {
    appUrl: (process.env.APP_URL || "http://localhost:3000").trim(),
    demoMode: process.env.DEMO_MODE !== "false",
    authSecret: process.env.AUTH_SECRET || "dev-insecure-fallback-change-me-in-env-32chars",
    otpPepper: process.env.OTP_PEPPER || "dev-otp-pepper-fallback-change-me-32chars",
    allowedAdminEmails,
    smtp: {
      host: (process.env.SMTP_HOST || "smtp.gmail.com").trim(),
      port: Number.parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_SECURE === "true",
      user: (process.env.SMTP_USER || "").trim(),
      pass: (process.env.SMTP_PASS || "").replace(/\s+/g, ""),
      from: (process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@rawnaq.local").trim(),
    },
    storageDriver: (process.env.STORAGE_DRIVER || "local").trim().toLowerCase(),
    localUploadDir: (process.env.LOCAL_UPLOAD_DIR || "storage/uploads").trim(),
    maxUploadSizeBytes:
      (Number.parseInt(process.env.MAX_UPLOAD_SIZE_MB || "5", 10) || 5) * 1024 * 1024,
    cloudinary: {
      cloudName: (process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
      apiKey: (process.env.CLOUDINARY_API_KEY || "").trim(),
      apiSecret: (process.env.CLOUDINARY_API_SECRET || "").trim(),
    },
    payment: {
      requestedMode: ((process.env.PAYMENT_MODE || "sandbox").trim().toLowerCase() === "paymob"
        ? "paymob"
        : "sandbox") as "sandbox" | "paymob",
      paymobSecretKey: (process.env.PAYMOB_SECRET_KEY || "").trim(),
      paymobPublicKey: (process.env.PAYMOB_PUBLIC_KEY || "").trim(),
      paymobCardIntegrationId: (process.env.PAYMOB_CARD_INTEGRATION_ID || "").trim(),
      paymobApplePayIntegrationId: (process.env.PAYMOB_APPLE_PAY_INTEGRATION_ID || "").trim(),
      paymobHmacSecret: (process.env.PAYMOB_HMAC_SECRET || "").trim(),
    },
  };
}

export function isPaymobConfigured(): boolean {
  const { payment } = getServerSecurityConfig();
  return Boolean(
    payment.requestedMode === "paymob" &&
      payment.paymobSecretKey &&
      payment.paymobCardIntegrationId &&
      payment.paymobHmacSecret
  );
}

export function getActivePaymentMode(): "sandbox" | "paymob" {
  return isPaymobConfigured() ? "paymob" : "sandbox";
}
