import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read Next's .env.local; load it if present (Node 20.12+).
try {
  process.loadEnvFile(".env.local");
} catch {
  /* no file in CI: env comes from the environment */
}

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  casing: "snake_case",
  dbCredentials: { url: process.env.DATABASE_URL },
  strict: true,
  verbose: true,
});
