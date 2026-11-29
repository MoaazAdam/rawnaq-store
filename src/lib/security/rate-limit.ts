import { prisma } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

export async function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowSeconds * 1000);

  const existing = await prisma.rateLimitEntry.findUnique({
    where: { key: bucketKey },
  });

  if (!existing || existing.resetAt <= now) {
    await prisma.rateLimitEntry.upsert({
      where: { key: bucketKey },
      create: { key: bucketKey, count: 1, resetAt: nextReset },
      update: { count: 1, resetAt: nextReset },
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: windowSeconds,
    };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  const updated = await prisma.rateLimitEntry.update({
    where: { key: bucketKey },
    data: { count: { increment: 1 } },
  });

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
  );

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - updated.count),
    retryAfterSeconds,
  };
}
