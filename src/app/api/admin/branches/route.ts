import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";
import { logAuditEvent } from "@/lib/security/audit";
import { branchInputSchema } from "@/lib/security/validation";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const branches = await prisma.branch.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ branches });
}

export async function POST(request: Request) {
  const auth = await requireAdminRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const parsed = branchInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid branch" }, { status: 400 });
  }
  const branch = await prisma.branch.create({ data: parsed.data });
  await logAuditEvent({
    session: auth.session,
    action: "BRANCH_CREATED",
    entityType: "Branch",
    entityId: branch.id,
    summary: `Created branch "${branch.nameEn}"`,
  });
  return NextResponse.json({ branch }, { status: 201 });
}
