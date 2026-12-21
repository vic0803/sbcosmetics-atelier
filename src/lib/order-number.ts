import crypto from "node:crypto";
import { Prisma } from "@/generated/prisma/client";

/** Retries for a random order-number collision before giving up with a 500. */
export const ORDER_NUMBER_ATTEMPTS = 5;

/** Human-friendly order number: `SB-<year>-<5 random digits>` (10000–99999). */
export function generateOrderNumber(now: Date = new Date()): string {
  const suffix = String(crypto.randomInt(10000, 100000));
  return `SB-${now.getFullYear()}-${suffix}`;
}

/** True when a Prisma unique violation was caused by the order number, not the idempotency key. */
export function isOrderNumberCollision(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") {
    return false;
  }
  const meta = (err.meta ?? {}) as {
    target?: unknown;
    driverAdapterError?: { cause?: { constraint?: { index?: unknown; fields?: unknown } } };
  };
  // Prisma 6 engine: meta.target = ["order_number"] | "orders_order_number_key".
  // Prisma 7 driver adapters: meta.driverAdapterError.cause.constraint = { index } | { fields }.
  const constraint = meta.driverAdapterError?.cause?.constraint;
  const candidates = [meta.target, constraint?.index, constraint?.fields]
    .flatMap((v) => (Array.isArray(v) ? v : [v]))
    .filter((v) => v !== undefined && v !== null)
    .map(String);
  return candidates.some((f) => f.includes("order_number") || f.includes("orderNumber"));
}
