import { AdminPageHeading } from "@/components/admin/AdminPageHeading";
import { prisma } from "@/lib/db";
import { requireAdminPageSession } from "@/lib/security/auth";
import { getServerAdminLocale } from "@/lib/i18n-server";
import { formatCurrency } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdminPageSession(["SUPER_ADMIN", "ORDER_MANAGER"]);
  const locale = await getServerAdminLocale();
  const isAr = locale === "ar";

  const customers = await prisma.customerUser.findMany({
    include: {
      orders: { select: { totalAmount: true, status: true } },
      addresses: { select: { area: true, streetAddress: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeading title={isAr ? "دليل العملاء (CRM)" : "Customers Directory"} />

      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
        <table className="admin-responsive w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--fg-muted)]">
            <tr>
              <th className="p-3.5 text-start">{isAr ? "العميل" : "Customer"}</th>
              <th className="p-3.5 text-start">{isAr ? "الهاتف" : "Phone"}</th>
              <th className="p-3.5 text-center">{isAr ? "الطلبات" : "Orders"}</th>
              <th className="p-3.5 text-end">{isAr ? "إجمالي الإنفاق (LTV)" : "Lifetime Spend"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {customers.map((c) => {
              const validOrders = c.orders.filter((o) => o.status !== "CANCELLED");
              const ltv = validOrders.reduce((s, o) => s + o.totalAmount, 0);
              return (
                <tr key={c.id}>
                  <td data-label={isAr ? "العميل" : "Customer"} className="p-3.5">
                    <div className="font-bold text-[var(--fg)]">{c.name}</div>
                    <div className="text-[var(--fg-muted)]" dir="ltr">{c.email}</div>
                  </td>
                  <td data-label={isAr ? "الهاتف" : "Phone"} className="p-3.5" dir="ltr">{c.defaultPhone || "—"}</td>
                  <td data-label={isAr ? "الطلبات" : "Orders"} className="p-3.5 text-center font-bold">{validOrders.length}</td>
                  <td data-label={isAr ? "إجمالي الإنفاق (LTV)" : "Lifetime Spend"} className="p-3.5 text-end font-bold text-[var(--accent)]">{formatCurrency(ltv, locale)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
