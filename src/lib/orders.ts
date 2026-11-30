import type { Order, OrderItem, Product } from "@prisma/client";
import type { ColorSwatch } from "./products";

export const CLIENT_MODIFIABLE_STATUSES = new Set([
  "NEW",
  "READY_FOR_PICKUP",
  "PREPARING",
]);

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
  customerName: string;
  customerPhone: string;
  deliveryArea: string | null;
  deliveryAddress: string | null;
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

export function serializeCustomerOrder(
  order: Order & {
    items: Array<OrderItem & { product?: Product | null }>;
  }
): CustomerOrderDTO {
  const canModify = CLIENT_MODIFIABLE_STATUSES.has(order.status);

  return {
    id: order.id,
    referenceCode: order.referenceCode,
    orderType: order.orderType,
    status: order.status,
    canModify,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryArea: order.deliveryArea,
    deliveryAddress: order.deliveryAddress,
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
            { name: item.selectedColor, hex: "#888888" },
          ])
        : [{ name: item.selectedColor, hex: "#888888" }];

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
