import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

export type NotificationType =
  | "ORDER_CREATED"
  | "ORDER_STATUS"
  | "RETURN_UPDATE"
  | "PAYMENT_UPDATE";

export interface CreateNotificationInput {
  customerUserId: string;
  orderId?: string | null;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  type: NotificationType;
  href?: string;
}

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function createCustomerNotification(
  input: CreateNotificationInput,
  db: DbClient = prisma
): Promise<void> {
  if (!input.customerUserId) return;
  try {
    await db.notification.create({
      data: {
        customerUserId: input.customerUserId,
        orderId: input.orderId ?? null,
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        bodyAr: input.bodyAr,
        bodyEn: input.bodyEn,
        type: input.type,
        href: input.href || "/orders",
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}

export function buildOrderStatusNotification(params: {
  referenceCode: string;
  status: string;
  branchNameAr?: string | null;
  branchNameEn?: string | null;
  estimatedDeliveryText?: string | null;
}): { titleAr: string; titleEn: string; bodyAr: string; bodyEn: string } | null {
  const { referenceCode, status, branchNameAr, branchNameEn, estimatedDeliveryText } = params;
  const etaAr = estimatedDeliveryText ? ` (الوقت المتوقع: ${estimatedDeliveryText})` : "";
  const etaEn = estimatedDeliveryText ? ` (Est. ${estimatedDeliveryText})` : "";

  switch (status) {
    case "READY_FOR_PICKUP":
      return {
        titleAr: "طلبك جاهز للاستلام",
        titleEn: "Your order is ready for pickup",
        bodyAr: branchNameAr
          ? `الطلب رقم ${referenceCode} جاهز الآن للاستلام من فرع ${branchNameAr}.${etaAr}`
          : `الطلب رقم ${referenceCode} جاهز الآن للاستلام من الفرع.${etaAr}`,
        bodyEn: branchNameEn
          ? `Order ${referenceCode} is ready for pickup at ${branchNameEn}.${etaEn}`
          : `Order ${referenceCode} is ready for pickup at our branch.${etaEn}`,
      };
    case "PREPARING":
    case "OUT_FOR_DELIVERY":
      return {
        titleAr: status === "OUT_FOR_DELIVERY" ? "طلبك في طريقه إليك" : "جارٍ تجهيز طلبك",
        titleEn:
          status === "OUT_FOR_DELIVERY"
            ? "Your order is on the way"
            : "Your order is being prepared",
        bodyAr: `تم تحديث حالة الطلب رقم ${referenceCode}${
          status === "OUT_FOR_DELIVERY" ? " وخرج للتوصيل" : " وبدأنا تجهيزه"
        }.${etaAr}`,
        bodyEn: `Order ${referenceCode} is now ${
          status === "OUT_FOR_DELIVERY" ? "out for delivery" : "being prepared"
        }.${etaEn}`,
      };
    case "PICKED_UP":
    case "DELIVERED":
      return {
        titleAr: "تم تسليم/استلام طلبك بنجاح",
        titleEn: "Your order has been completed",
        bodyAr: `شكراً لتسوقك من رَونق! اكتمل الطلب رقم ${referenceCode} بنجاح. يمكنك الآن تقييم منتجاتك أو طلب إرجاع خلال 14 يوماً.`,
        bodyEn: `Thank you for shopping with Rawnaq! Order ${referenceCode} is complete. You can now review your items or request a return within 14 days.`,
      };
    case "CANCELLED":
      return {
        titleAr: "تم إلغاء الطلب",
        titleEn: "Your order was cancelled",
        bodyAr: `تم إلغاء الطلب رقم ${referenceCode}. إذا كان الطلب مدفوعاً إلكترونياً فسيتم متابعة استرداد المبلغ.`,
        bodyEn: `Order ${referenceCode} has been cancelled. If paid online, a refund will be processed shortly.`,
      };
    default:
      return null;
  }
}

export function buildPaymentNotification(params: {
  referenceCode: string;
  paymentStatus: "PAID" | "FAILED" | "REFUNDED" | "REFUND_PENDING";
}): { titleAr: string; titleEn: string; bodyAr: string; bodyEn: string } {
  const { referenceCode, paymentStatus } = params;
  switch (paymentStatus) {
    case "PAID":
      return {
        titleAr: "تم تأكيد الدفع بنجاح",
        titleEn: "Payment confirmed",
        bodyAr: `تم تأكيد عملية الدفع للطلب رقم ${referenceCode} بنجاح.`,
        bodyEn: `Payment for order ${referenceCode} has been confirmed.`,
      };
    case "FAILED":
      return {
        titleAr: "فشلت عملية الدفع",
        titleEn: "Payment failed",
        bodyAr: `لم تكتمل عملية الدفع للطلب رقم ${referenceCode}. يمكنك المحاولة مجدداً أو اختيار الدفع عند الاستلام.`,
        bodyEn: `Payment for order ${referenceCode} could not be completed. Please try again or choose Cash on Delivery.`,
      };
    case "REFUND_PENDING":
      return {
        titleAr: "طلب استرداد المبلغ قيد المتابعة",
        titleEn: "Refund pending",
        bodyAr: `جاري مراجعة استرداد المبلغ للطلب رقم ${referenceCode}.`,
        bodyEn: `Your refund for order ${referenceCode} is being processed.`,
      };
    case "REFUNDED":
      return {
        titleAr: "تم استرداد المبلغ",
        titleEn: "Payment refunded",
        bodyAr: `تم استرداد مبلغ الطلب رقم ${referenceCode} بنجاح.`,
        bodyEn: `Your payment for order ${referenceCode} has been refunded.`,
      };
  }
}
