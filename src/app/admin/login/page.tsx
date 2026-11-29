import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security/auth";
import { getServerSecurityConfig } from "@/lib/config";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const { demoMode, allowedAdminEmails } = getServerSecurityConfig();
  const demoEmail = allowedAdminEmails[0] || "demo-admin@tasaheel-demo.com";

  return <AdminLoginForm demoMode={demoMode} demoEmail={demoEmail} />;
}
