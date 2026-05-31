import { defineConfig } from "drizzle-kit";

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? "";

function getDbCredentials() {
  if (!connectionString) {
    return { url: "" };
  }

  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");
  const useSsl =
    (sslMode !== null && sslMode !== "disable") || url.hostname.endsWith(".rds.amazonaws.com");

  if (!useSsl) {
    return { url: connectionString };
  }

  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    ssl: "require" as const,
  };
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: getDbCredentials(),
});
