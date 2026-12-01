import { timingSafeEqual } from "node:crypto";

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const AUDIT_LOG_RETENTION_DAYS = 30;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function isAuthorized(authorization: string | null, secret: string | undefined) {
  if (!authorization || !secret) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cutoff = new Date(Date.now() - AUDIT_LOG_RETENTION_DAYS * DAY_IN_MS);

  try {
    const result = await prisma.auditLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });

    return Response.json(
      {
        deleted: result.count,
        cutoff: cutoff.toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("[cron/audit-retention] Audit log cleanup failed.");
    return Response.json(
      { error: "Audit log cleanup failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
