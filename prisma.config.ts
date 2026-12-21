import path from "node:path";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads .env on its own. Node's built-in loader keeps us dependency-free;
// in CI / production the variables come from the environment and .env may not exist.
try {
  process.loadEnvFile?.(path.resolve(process.cwd(), ".env"));
} catch {
  // .env is optional
}

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI (migrate / db push / studio) uses the direct, non-pooled connection when available.
    // `prisma generate` does not connect, so an empty value is fine there (e.g. in CI).
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
