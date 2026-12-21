import crypto from "node:crypto";
import type { Prisma, UserRole } from "@/generated/prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { getServerSession } from "./server-session";

export const STAFF_ROLES: readonly UserRole[] = [
  "admin",
  "content_manager",
  "order_manager",
  "warehouse",
];

export const CONTENT_ROLES: readonly UserRole[] = ["admin", "content_manager"];
export const ORDER_ROLES: readonly UserRole[] = ["admin", "order_manager"];
export const WAREHOUSE_ROLES: readonly UserRole[] = ["admin", "warehouse"];

export const ADMIN_SESSION_COOKIE = "sb_admin_session";
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminUserContext {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

function getSigningSecret(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET || process.env.BETTER_AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "ADMIN_SESSION_SECRET or BETTER_AUTH_SECRET must be set in production"
    );
  }
  return "sb-atelier-local-admin-secret-dev-only";
}

export function getAdminCredentials(): {
  username: string;
  password: string;
} | null {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (username && password) {
    return { username, password };
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return {
    username: username || "admin",
    password: password || "admin",
  };
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expected = getAdminCredentials();
  if (!expected) return false;
  const userOk = safeEqual(username.trim(), expected.username);
  const passOk = safeEqual(password, expected.password);
  return userOk && passOk;
}

export function createAdminSessionToken(username: string): string {
  const payload = {
    sub: `staff:${username}`,
    username,
    role: "admin" as UserRole,
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined
): AdminUserContext | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  let secret: string;
  try {
    secret = getSigningSecret();
  } catch {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as {
      sub?: string;
      username?: string;
      role?: UserRole;
      exp?: number;
    };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (!parsed.role || !STAFF_ROLES.includes(parsed.role)) {
      return null;
    }
    const role: UserRole = parsed.role;
    const username = parsed.username || "admin";
    return {
      id: parsed.sub || `staff:${username}`,
      email: `${username}@sbcosmetics.ua`,
      name: username === "admin" ? "Atelier Administrator" : username,
      role,
    };
  } catch {
    return null;
  }
}

async function getCookieAdminUser(): Promise<AdminUserContext | null> {
  try {
    const store = await cookies();
    const token = store.get(ADMIN_SESSION_COOKIE)?.value;
    return verifyAdminSessionToken(token);
  } catch {
    return null;
  }
}

export async function getAdminUser(): Promise<AdminUserContext | null> {
  const cookieUser = await getCookieAdminUser();
  if (cookieUser) return cookieUser;

  try {
    const session = await getServerSession();
    if (!session?.user?.id) return null;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) return null;
    if (!STAFF_ROLES.includes(user.role)) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  } catch {
    return null;
  }
}

export async function requireAdminPage(
  allowedRoles: readonly UserRole[] = STAFF_ROLES
): Promise<AdminUserContext | null> {
  const user = await getAdminUser();
  if (!user) return null;
  if (!allowedRoles.includes(user.role)) {
    redirect("/admin");
  }
  return user;
}

export async function requireAdminApi(
  allowedRoles: readonly UserRole[] = STAFF_ROLES
): Promise<
  | { ok: true; user: AdminUserContext }
  | { ok: false; response: NextResponse }
> {
  const cookieUser = await getCookieAdminUser();
  if (cookieUser) {
    if (!allowedRoles.includes(cookieUser.role)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Insufficient permissions for this admin action" },
          { status: 403 }
        ),
      };
    }
    return { ok: true, user: cookieUser };
  }

  const session = await getServerSession();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt || !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions for this admin action" },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

export async function logAuditEvent(input: {
  actorId: string;
  objectType: string;
  objectId: string;
  action: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  try {
    await prisma.auditEvent.create({
      data: {
        actorId: input.actorId,
        objectType: input.objectType,
        objectId: input.objectId,
        action: input.action,
        before:
          input.before !== undefined
            ? (input.before as Prisma.InputJsonValue)
            : undefined,
        after:
          input.after !== undefined
            ? (input.after as Prisma.InputJsonValue)
            : undefined,
      },
    });
  } catch (err) {
    console.error("[audit] failed to write audit event:", err);
  }
}
