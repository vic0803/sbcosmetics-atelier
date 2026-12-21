/**
 * Prisma smoke test against the configured database. Everything runs inside transactions that
 * are rolled back, so no data is changed and no outbox events (email / Telegram) are created.
 *
 *   npx tsx scripts/prisma-smoke.ts
 */
import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import { isOrderNumberCollision } from "../src/lib/order-number";

class Rollback extends Error {}

async function inRollback(fn: (tx: Prisma.TransactionClient) => Promise<void>) {
  try {
    await prisma.$transaction(async (tx) => {
      await fn(tx);
      throw new Rollback();
    });
  } catch (err) {
    if (!(err instanceof Rollback)) throw err;
  }
}

async function main() {
  const results: Record<string, unknown> = {};

  results.products = await prisma.product.count();
  results.variants = await prisma.productVariant.count({ where: { isActive: true } });

  // Raw tagged templates with row locks + bigint casts (orders / promo / certificate paths)
  await inRollback(async (tx) => {
    const promos = await tx.$queryRaw<Array<{ id: string; code: string }>>`
      SELECT id, code FROM promo_codes WHERE is_active = true FOR UPDATE`;
    const counts = await tx.$queryRaw<Array<{ cnt: bigint }>>`
      SELECT COUNT(*)::bigint AS cnt FROM orders`;
    results.rawPromoRows = promos.length;
    results.rawCountType = typeof counts[0]?.cnt;
  });

  // Unique-violation shape: our order-number retry depends on it
  const existing = await prisma.order.findFirst({ select: { orderNumber: true } });
  if (existing) {
    await inRollback(async (tx) => {
      try {
        await tx.$executeRaw`SAVEPOINT dup`;
        const order = await tx.order.findFirstOrThrow({ where: { orderNumber: existing.orderNumber } });
        const rest: Record<string, unknown> = { ...order };
        for (const k of ["id", "createdAt", "updatedAt"]) delete rest[k];
        await tx.order.create({
          data: { ...(rest as Prisma.OrderUncheckedCreateInput), idempotencyKey: `smoke-${Date.now()}` },
        });
        results.duplicateOrderNumber = "NOT REJECTED (unexpected)";
      } catch (err) {
        results.duplicateIsKnownError = err instanceof Prisma.PrismaClientKnownRequestError;
        results.duplicateCode = (err as { code?: string }).code;
        results.duplicateMeta = (err as { meta?: unknown }).meta;
        results.isOrderNumberCollision = isOrderNumberCollision(err);
      }
    }).catch((e) => {
      results.rollbackError = String(e).slice(0, 200);
    });
  } else {
    results.duplicateOrderNumber = "skipped: no orders in DB";
  }

  console.log(JSON.stringify(results, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
