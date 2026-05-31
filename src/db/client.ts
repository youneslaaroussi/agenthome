import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

let pool: Pool | null = null;

function getConnectionConfig() {
  if (!connectionString) {
    throw new Error("DATABASE_URL or POSTGRES_URL is required for database access.");
  }

  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");
  const useSsl =
    (sslMode !== null && sslMode !== "disable") || url.hostname.endsWith(".rds.amazonaws.com");

  url.searchParams.delete("sslmode");

  return {
    connectionString: url.toString(),
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  };
}

export function hasDatabase() {
  return Boolean(connectionString);
}

export function getDb() {
  if (!pool) {
    const config = getConnectionConfig();
    pool = new Pool({
      connectionString: config.connectionString,
      max: 5,
      ssl: config.ssl,
    });
  }

  return drizzle(pool, { schema });
}

export async function closeDb() {
  await pool?.end();
  pool = null;
}
