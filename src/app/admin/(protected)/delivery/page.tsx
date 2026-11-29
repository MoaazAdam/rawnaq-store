import { prisma } from "@/lib/db";
import { OrdersManager } from "@/components/admin/OrdersManager";

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  const orders = await prisma.order.findMany({
    where: { orderType: "DELIVERY", status: { not: "CANCELLED" } },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  const serialized = orders.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
  }));

  return <OrdersManager mode="DELIVERY" initialOrders={serialized} />;
}
