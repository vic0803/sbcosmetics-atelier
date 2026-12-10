import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession, hashCertificateCode } from "@/lib/server-session";

const redeemSchema = z.object({
  code: z.string().trim().min(3).max(64),
});

function formatDateDots(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid certificate code" }, { status: 400 });
  }

  const codeHash = hashCertificateCode(parsed.data.code);
  const cert = await prisma.giftCertificate.findUnique({ where: { codeHash } });

  if (!cert) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (cert.status !== "active" || cert.balanceMinor <= 0) {
    return NextResponse.json({ error: "NOT_ACTIVE" }, { status: 409 });
  }

  if (cert.expiresAt < new Date()) {
    return NextResponse.json({ error: "EXPIRED" }, { status: 409 });
  }

  if (cert.ownerUserId && cert.ownerUserId !== session.user.id) {
    return NextResponse.json({ error: "ALREADY_CLAIMED" }, { status: 409 });
  }

  const alreadyOwned = cert.ownerUserId === session.user.id;
  if (!alreadyOwned) {
    const claimed = await prisma.giftCertificate.updateMany({
      where: {
        id: cert.id,
        ownerUserId: null,
        status: "active",
        balanceMinor: { gt: 0 },
      },
      data: { ownerUserId: session.user.id },
    });
    if (claimed.count === 0) {
      return NextResponse.json({ error: "ALREADY_CLAIMED" }, { status: 409 });
    }
  }
  const attached = await prisma.giftCertificate.findUniqueOrThrow({
    where: { id: cert.id },
  });

  return NextResponse.json({
    alreadyOwned,
    certificate: {
      id: attached.id,
      code: `••••-${attached.codeLast4}`,
      amount: Math.round(attached.balanceMinor / 100),
      status: attached.status === "active" && attached.balanceMinor > 0 ? "active" : "used",
      validUntil: formatDateDots(attached.expiresAt),
      titleUk: attached.titleUk,
      titleEn: attached.titleEn,
    },
  });
}
