import crypto from "node:crypto";
import { Prisma } from "@prisma/client";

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
  const target = (err.meta as { target?: unknown } | undefined)?.target;
  const fields = Array.isArray(target) ? target.map(String) : [String(target ?? "")];
  return fields.some((f) => f.includes("order_number") || f.includes("orderNumber"));
}
