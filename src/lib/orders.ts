import type { Branch, Order, OrderItem, Product } from "@prisma/client";
import type { ColorSwatch } from "./products";

export const CLIENT_MODIFIABLE_STATUSES = new Set([
  "NEW",
  "READY_FOR_PICKUP",
  "PREPARING",
]);

export const PAYMENT_STATUS_LABELS: Record<
  string,
  { ar: string; en: string; badgeClass: string }
> = {
  UNPAID: {
    ar: "غير مدفوع",
    en: "Unpaid",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  },
  PENDING: {
    ar: "بانتظار الدفع",
    en: "Pending",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  PAID: {
    ar: "مدفوع ✓",
    en: "Paid ✓",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  FAILED: {
    ar: "فشل الدفع",
    en: "Failed",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  REFUND_PENDING: {
    ar: "بانتظار الاسترداد",
    en: "Refund Pending",
    badgeClass: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  },
  REFUNDED: {
    ar: "تم الاسترداد",
    en: "Refunded",
    badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  },
};

export const PAYMENT_METHOD_LABELS: Record<string, { ar: string; en: string }> = {
  COD: { ar: "الدفع عند الاستلام / بالفرع", en: "Cash on Delivery / Pay at Branch" },
  PAYMOB_CARD: { ar: "بطاقة بنكية عبر Paymob", en: "Card via Paymob" },
  APPLE_PAY: { ar: "Apple Pay", en: "Apple Pay" },
};

export interface CustomerOrderItemDTO {
  id: string;
  productId: string | null;
  productTitleSnapshot: string;
  productImageSnapshot: string | null;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPriceSnapshot: number;
  availableSizes: string[];
  availableColors: ColorSwatch[];
  maxOrderQuantity: number;
  canEditItem: boolean;
}

export interface CustomerOrderDTO {
  id: string;
  referenceCode: string;
  orderType: string;
  status: string;
  canModify: boolean;
  canRequestReturn: boolean;
  customerName: string;
  customerPhone: string;
  deliveryArea: string | null;
  deliveryAddress: string | null;
  pickupBranchId: string | null;
  pickupBranchNameAr: string | null;
  pickupBranchNameEn: string | null;
  couponCode: string | null;
  discountAmount: number;
  estimatedDeliveryText: string | null;
  paymentMethod: string;
  paymentStatus: string;
  paymentProvider: string;
  paidAt: string | null;
  subtotalAmount: number;
  deliveryFee: number;
  totalAmount: number;
  createdAt: string;
  items: CustomerOrderItemDTO[];
}

function safeJson<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isWithinReturnWindow(date: Date, days = 14): boolean {
  const diffMs = Date.now() - date.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

export function serializeCustomerOrder(
  order: Order & {
    items: Array<OrderItem & { product?: Product | null }>;
    pickupBranch?: Branch | null;
  }
): CustomerOrderDTO {
  const canModify = CLIENT_MODIFIABLE_STATUSES.has(order.status);
  const isCompleted = order.status === "PICKED_UP" || order.status === "DELIVERED";
  const canRequestReturn = isCompleted && isWithinReturnWindow(order.updatedAt, 14);

  return {
    id: order.id,
    referenceCode: order.referenceCode,
    orderType: order.orderType,
    status: order.status,
    canModify,
    canRequestReturn,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryArea: order.deliveryArea,
    deliveryAddress: order.deliveryAddress,
    pickupBranchId: order.pickupBranchId ?? null,
    pickupBranchNameAr: order.pickupBranch?.nameAr ?? null,
    pickupBranchNameEn: order.pickupBranch?.nameEn ?? null,
    couponCode: order.couponCode ?? null,
    discountAmount: order.discountAmount ?? 0,
    estimatedDeliveryText: order.estimatedDeliveryText ?? null,
    paymentMethod: order.paymentMethod || "COD",
    paymentStatus: order.paymentStatus || "UNPAID",
    paymentProvider: order.paymentProvider || "NONE",
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    subtotalAmount: order.subtotalAmount,
    deliveryFee: order.deliveryFee,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => {
      const prod = item.product;
      const availableSizes = prod
        ? safeJson<string[]>(prod.sizesJson, [item.selectedSize])
        : [item.selectedSize];
      const availableColors = prod
        ? safeJson<ColorSwatch[]>(prod.colorsJson, [
            { name: item.selectedColor, hex: "" },
          ])
        : [{ name: item.selectedColor, hex: "" }];

      return {
        id: item.id,
        productId: item.productId,
        productTitleSnapshot: item.productTitleSnapshot,
        productImageSnapshot: item.productImageSnapshot,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        quantity: item.quantity,
        unitPriceSnapshot: item.unitPriceSnapshot,
        availableSizes,
        availableColors,
        maxOrderQuantity: prod?.maxOrderQuantity ?? 5,
        canEditItem: Boolean(canModify && prod && prod.inStock),
      };
    }),
  };
}
