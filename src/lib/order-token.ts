import crypto from "node:crypto";

function getSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET must be set in production");
  }
  return "sb_atelier_local_dev_secret";
}

export function createOrderTrackingToken(orderId: string, orderNumber: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`order-track:${orderId}:${orderNumber}`)
    .digest("base64url")
    .slice(0, 32);
}

export function verifyOrderTrackingToken(
  orderId: string,
  orderNumber: string,
  token: string | null | undefined
): boolean {
  if (!token) return false;
  const expected = createOrderTrackingToken(orderId, orderNumber);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
