import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "../src/generated/prisma/client";
import {
  generateOrderNumber,
  isOrderNumberCollision,
} from "../src/lib/order-number";
import { verifyOrderTrackingToken, createOrderTrackingToken } from "../src/lib/order-token";
import { getClientIp, hitRateLimit, resetRateLimitStore } from "../src/lib/rate-limit";

const uniqueError = (target: unknown) =>
  new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
    meta: { target },
  });

test("generateOrderNumber returns SB-<year>-<5 digits> across the whole 10000–99999 range", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const n = generateOrderNumber(new Date("2026-12-21T10:00:00Z"));
    assert.match(n, /^SB-2026-\d{5}$/);
    const suffix = Number(n.slice(-5));
    assert.ok(suffix >= 10000 && suffix <= 99999);
    seen.add(n);
  }
  assert.ok(seen.size > 1900, "numbers should be random, not sequential or constant");
});

/** Shape produced by Prisma 7 driver adapters (captured from @prisma/adapter-pg against Postgres 16). */
const adapterUniqueError = (constraint: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
    meta: {
      modelName: "Order",
      driverAdapterError: {
        name: "DriverAdapterError",
        cause: { originalCode: "23505", kind: "UniqueConstraintViolation", constraint, table: "orders" },
      },
    },
  });

test("isOrderNumberCollision understands Prisma 7 driver-adapter errors", () => {
  assert.equal(isOrderNumberCollision(adapterUniqueError({ index: "orders_order_number_key" })), true);
  assert.equal(isOrderNumberCollision(adapterUniqueError({ fields: ["order_number"] })), true);
  assert.equal(isOrderNumberCollision(adapterUniqueError({ index: "orders_idempotency_key_key" })), false);
});

test("isOrderNumberCollision only matches unique violations on the order number column", () => {
  assert.equal(isOrderNumberCollision(uniqueError(["order_number"])), true);
  assert.equal(isOrderNumberCollision(uniqueError("orders_order_number_key")), true);
  assert.equal(isOrderNumberCollision(uniqueError(["idempotency_key"])), false);
  assert.equal(isOrderNumberCollision(new Error("boom")), false);
  const otherCode = new Prisma.PrismaClientKnownRequestError("FK", {
    code: "P2003",
    clientVersion: "test",
    meta: { target: ["order_number"] },
  });
  assert.equal(isOrderNumberCollision(otherCode), false);
});

test("hitRateLimit allows max hits per window, then blocks with Retry-After, then recovers", () => {
  resetRateLimitStore();
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) {
    assert.equal(hitRateLimit("k", 3, 60_000, t0 + i).allowed, true);
  }
  const blocked = hitRateLimit("k", 3, 60_000, t0 + 10);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 59 && blocked.retryAfterSec <= 60);
  assert.equal(hitRateLimit("other", 3, 60_000, t0 + 10).allowed, true, "keys are independent");
  assert.equal(hitRateLimit("k", 3, 60_000, t0 + 60_001).allowed, true, "window slides");
});

test("getClientIp prefers x-real-ip, then the right-most x-forwarded-for hop", () => {
  const req = (headers: Record<string, string>) => new Request("http://x", { headers });
  assert.equal(getClientIp(req({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9" })), "1.1.1.1");
  assert.equal(getClientIp(req({ "x-forwarded-for": "6.6.6.6, 2.2.2.2" })), "2.2.2.2");
  assert.equal(getClientIp(req({})), "unknown");
});

test("order tracking token is bound to order id and number", () => {
  const token = createOrderTrackingToken("order-1", "SB-2026-12345");
  assert.equal(verifyOrderTrackingToken("order-1", "SB-2026-12345", token), true);
  assert.equal(verifyOrderTrackingToken("order-2", "SB-2026-12345", token), false);
  assert.equal(verifyOrderTrackingToken("order-1", "SB-2026-54321", token), false);
  assert.equal(verifyOrderTrackingToken("order-1", "SB-2026-12345", null), false);
  assert.equal(verifyOrderTrackingToken("order-1", "SB-2026-12345", token.slice(0, -1) + "x"), false);
});
