import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { processPendingOutboxEvents } from "@/lib/outbox-processor";
import { prisma } from "@/lib/prisma";

const outboxActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("process") }),
  z.object({
    action: z.literal("retry"),
    eventId: z.string().uuid(),
  }),
]);

export async function GET() {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const [events, counts] = await Promise.all([
    prisma.outboxEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.outboxEvent.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const summary = {
    pending: 0,
    processing: 0,
    succeeded: 0,
    failed: 0,
    unknown_outcome: 0,
  };
  for (const row of counts) {
    summary[row.status] = row._count._all;
  }

  return NextResponse.json({
    summary,
    events: events.map((ev) => ({
      id: ev.id,
      eventType: ev.eventType,
      aggregateType: ev.aggregateType,
      aggregateId: ev.aggregateId,
      operationKey: ev.operationKey,
      status: ev.status,
      attempts: ev.attempts,
      lastError: ev.lastError,
      nextRunAt: ev.nextRunAt.toISOString(),
      createdAt: ev.createdAt.toISOString(),
      processedAt: ev.processedAt?.toISOString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = outboxActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid outbox action", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "process") {
    const result = await processPendingOutboxEvents(25);
    await logAuditEvent({
      actorId: authResult.user.id,
      objectType: "outbox",
      objectId: "batch",
      action: "outbox.manual_process",
      after: result,
    });
    return NextResponse.json({ ok: true, result });
  }

  const event = await prisma.outboxEvent.findUnique({
    where: { id: parsed.data.eventId },
  });
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  await prisma.outboxEvent.update({
    where: { id: event.id },
    data: {
      status: "pending",
      attempts: 0,
      nextRunAt: new Date(),
      lastError: null,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "outbox",
    objectId: event.id,
    action: "outbox.manual_retry",
    before: { status: event.status, attempts: event.attempts },
    after: { status: "pending", attempts: 0 },
  });

  return NextResponse.json({ ok: true, retriedId: event.id });
}
