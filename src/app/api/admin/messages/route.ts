import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminRole } from "@/lib/security/auth";

export async function GET() {
  const auth = await requireAdminRole(["SUPER_ADMIN", "ORDER_MANAGER"]);
  if (auth.error) return auth.error;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ messages });
}
