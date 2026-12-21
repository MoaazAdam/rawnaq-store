import { History } from "lucide-react";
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
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--fg)]">
        <History className="w-6 h-6 text-[var(--accent)]" />
        <span>{isAr ? "سجل النشاط الإداري" : "Audit Log"}</span>
      </h1>

      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
        <table className="w-full text-xs">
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
                  <td className="p-3 whitespace-nowrap text-[var(--fg-muted)]" dir="ltr">
                    {l.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                  </td>
                  <td className="p-3">
                    <div className="font-semibold text-[var(--fg)]" dir="ltr">{l.adminEmail}</div>
                    <div className="text-[10px] text-[var(--accent)] font-bold">{l.adminRole}</div>
                  </td>
                  <td className="p-3 font-mono font-bold">{l.action}</td>
                  <td className="p-3 text-[var(--fg-muted)]">{l.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
