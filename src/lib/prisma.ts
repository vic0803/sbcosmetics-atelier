import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  // No throw when DATABASE_URL is missing: the static GitHub Pages build imports this module
  // without a database, and catalog/journal loaders already fall back to bundled data when a
  // query fails. The connection error surfaces on the first query instead.
  const connectionString = process.env.DATABASE_URL;
  // Prisma 7 talks to Postgres through node-postgres. Its pool has no connect timeout by
  // default; 5 s matches the Prisma 6 engine so a dead database fails fast instead of hanging.
  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 5_000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
