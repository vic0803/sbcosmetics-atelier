import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  logAuditEvent,
  ORDER_ROLES,
  requireAdminApi,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(""),
  notesInternal: z.string().max(2000).optional().default(""),
});

const updateCustomerSchema = z.object({
  userId: z.string().min(1),
  phone: z.string().trim().max(40).optional(),
  notesInternal: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = createCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Перевірте ім’я та коректність email", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const normalizedEmail = data.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Клієнт з email ${normalizedEmail} вже існує в базі.` },
      { status: 409 }
    );
  }

  const userId = crypto.randomUUID();
  const [firstName, ...rest] = data.name.split(/\s+/);
  const lastName = rest.join(" ") || null;

  const created = await prisma.user.create({
    data: {
      id: userId,
      name: data.name,
      email: normalizedEmail,
      emailVerified: false,
      role: "customer",
      profile: {
        create: {
          firstName: firstName || null,
          lastName,
          phone: data.phone || null,
          notesInternal: data.notesInternal.trim() || null,
        },
      },
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "customer",
    objectId: created.id,
    action: "crm.customer_create",
    after: { email: created.email, name: created.name },
  });

  return NextResponse.json({ customer: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi(ORDER_ROLES);
  if (!authResult.ok) return authResult.response;

  const body = await request.json().catch(() => null);
  const parsed = updateCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid customer update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { userId, phone, notesInternal } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  await prisma.customerProfile.upsert({
    where: { userId },
    update: {
      ...(phone !== undefined ? { phone: phone || null } : {}),
      ...(notesInternal !== undefined
        ? { notesInternal: notesInternal.trim() || null }
        : {}),
    },
    create: {
      userId,
      phone: phone || null,
      notesInternal: notesInternal?.trim() || null,
    },
  });

  await logAuditEvent({
    actorId: authResult.user.id,
    objectType: "customer_profile",
    objectId: userId,
    action: "crm.customer_update",
    after: { email: user.email },
  });

  return NextResponse.json({ ok: true });
}
