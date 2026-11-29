import { prisma } from "@/lib/db";
import { OrdersManager } from "@/components/admin/OrdersManager";

export const dynamic = "force-dynamic";

export default async function AdminCancelledOrdersPage() {
  const orders = await prisma.order.findMany({
    where: { status: "CANCELLED" },
    include: { items: true },
    orderBy: { updatedAt: "desc" },
  });

  const serialized = orders.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
  }));

  return <OrdersManager mode="CANCELLED" initialOrders={serialized} />;
}
