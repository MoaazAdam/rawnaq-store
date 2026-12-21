import { requireAdminPageSession } from "@/lib/security/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminPageSession();

  return (
    <AdminShell
      adminName={session.name}
      adminEmail={session.email}
      adminRole={session.role}
    >
      {children}
    </AdminShell>
  );
}
