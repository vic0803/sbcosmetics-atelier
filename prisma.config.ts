import path from "node:path";
import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile?.(path.resolve(process.cwd(), ".env"));
} catch {
  // .env may not exist in CI or production environments
}

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
});
