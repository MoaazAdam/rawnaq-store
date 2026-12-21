import { prisma } from "@/lib/db";
import type { AdminSessionPayload } from "@/lib/security/auth";

export interface AuditEventInput {
  session?: Pick<AdminSessionPayload, "userId" | "email" | "role"> | null;
  adminEmail?: string;
  adminRole?: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        adminUserId: input.session?.userId ?? null,
        adminEmail: input.session?.email ?? input.adminEmail ?? "system",
        adminRole: input.session?.role ?? input.adminRole ?? "SYSTEM",
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        metadataJson: JSON.stringify(input.metadata ?? {}),
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
