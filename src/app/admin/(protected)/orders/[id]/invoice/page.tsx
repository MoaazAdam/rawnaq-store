import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminPageSession } from "@/lib/security/auth";
import { getPublicStoreConfig } from "@/lib/config";
import { PrintInvoiceButton } from "@/components/admin/PrintInvoiceButton";

export const dynamic = "force-dynamic";

export default async function OrderInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPageSession(["SUPER_ADMIN", "ORDER_MANAGER"]);
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, pickupBranch: true },
  });
  if (!order) notFound();
  const cfg = getPublicStoreConfig();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/admin/reservations" className="text-xs font-bold text-[var(--accent)] hover:underline">
          ← العودة للطلبات / Back to Orders
        </Link>
        <PrintInvoiceButton />
      </div>

      <article className="rounded-3xl border border-[var(--border)] bg-white text-zinc-900 p-8 space-y-6 shadow-sm">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-5">
          <div>
            <h1 className="text-2xl font-extrabold">{cfg.storeName}</h1>
            <p className="text-xs text-zinc-500 mt-1">{cfg.address}</p>
            <p className="text-xs text-zinc-500" dir="ltr">{cfg.whatsapp}</p>
          </div>
          <div className="text-end">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Invoice / فاتورة</p>
            <p className="font-mono text-lg font-extrabold" dir="ltr">{order.referenceCode}</p>
            <p className="text-xs text-zinc-500">{order.createdAt.toLocaleDateString("en-GB")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-bold text-zinc-500">Customer / العميل</p>
            <p className="font-bold text-sm">{order.customerName}</p>
            <p dir="ltr">{order.customerPhone}</p>
            {order.orderType === "DELIVERY" ? (
              <p>{order.deliveryArea} — {order.deliveryAddress}</p>
            ) : (
              <p>Pickup Branch: {order.pickupBranch?.nameAr || "Main Branch"}</p>
            )}
          </div>
          <div className="text-end space-y-1">
            <p className="font-bold text-zinc-500">Payment / الدفع</p>
            <p className="font-bold">{order.paymentMethod}</p>
            <p className="inline-block rounded-full border border-zinc-300 px-2.5 py-0.5 font-bold">
              {order.paymentStatus}
            </p>
          </div>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-y border-zinc-200 text-zinc-500">
              <th className="py-2.5 text-start">Item / المنتج</th>
              <th className="py-2.5 text-center">Options</th>
              <th className="py-2.5 text-center">Qty</th>
              <th className="py-2.5 text-end">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {order.items.map((it) => (
              <tr key={it.id}>
                <td className="py-3 font-semibold">{it.productTitleSnapshot}</td>
                <td className="py-3 text-center text-zinc-500">
                  {[it.selectedSize, it.selectedColor].filter(Boolean).join(" / ") || "—"}
                </td>
                <td className="py-3 text-center">{it.quantity}</td>
                <td className="py-3 text-end font-semibold">{it.unitPriceSnapshot * it.quantity} EGP</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-zinc-200 pt-4 space-y-1.5 text-xs ms-auto max-w-xs">
          <div className="flex justify-between">
            <span className="text-zinc-500">Subtotal</span>
            <span>{order.subtotalAmount} EGP</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount ({order.couponCode})</span>
              <span>-{order.discountAmount} EGP</span>
            </div>
          )}
          {order.deliveryFee > 0 && (
            <div className="flex justify-between">
              <span className="text-zinc-500">Delivery</span>
              <span>{order.deliveryFee} EGP</span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold border-t border-zinc-200 pt-2">
            <span>Total</span>
            <span>{order.totalAmount} EGP</span>
          </div>
        </div>
      </article>
    </div>
  );
}
