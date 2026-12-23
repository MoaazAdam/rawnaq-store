import { AdminPageHeading } from "@/components/admin/AdminPageHeading";
import { prisma } from "@/lib/db";
import { requireAdminPageSession } from "@/lib/security/auth";
import { getServerAdminLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  await requireAdminPageSession(["SUPER_ADMIN"]);
  const locale = await getServerAdminLocale();
  const isAr = locale === "ar";

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeading title={isAr ? "سجل النشاط الإداري" : "Audit Log"} />

      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
        <table className="admin-responsive w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--fg-muted)]">
            <tr>
              <th className="p-3 text-start">{isAr ? "الوقت" : "Time"}</th>
              <th className="p-3 text-start">{isAr ? "المسؤول" : "Admin"}</th>
              <th className="p-3 text-start">{isAr ? "الإجراء" : "Action"}</th>
              <th className="p-3 text-start">{isAr ? "التفاصيل" : "Summary"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-[var(--fg-muted)]">
                  {isAr ? "لا توجد أحداث مسجلة بعد." : "No audit events recorded yet."}
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td data-label={isAr ? "الوقت" : "Time"} className="p-3 whitespace-nowrap text-[var(--fg-muted)]" dir="ltr">
                    {l.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                  </td>
                  <td data-label={isAr ? "المسؤول" : "Admin"} className="p-3">
                    <div className="font-semibold text-[var(--fg)]" dir="ltr">{l.adminEmail}</div>
                    <div className="text-[10px] text-[var(--accent)] font-bold">{l.adminRole}</div>
                  </td>
                  <td data-label={isAr ? "الإجراء" : "Action"} className="p-3 font-mono font-bold">{l.action}</td>
                  <td data-label={isAr ? "التفاصيل" : "Summary"} className="p-3 text-[var(--fg-muted)]">{l.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
