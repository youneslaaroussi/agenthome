import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

let pool: Pool | null = null;

export function hasDatabase() {
  return Boolean(connectionString);
}

export function getDb() {
  if (!connectionString) {
    throw new Error("DATABASE_URL or POSTGRES_URL is required for database access.");
  }

  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 5,
      ssl: connectionString.includes("sslmode=require")
        ? { rejectUnauthorized: false }
        : undefined,
    });
  }

  return drizzle(pool, { schema });
}

export async function closeDb() {
  await pool?.end();
  pool = null;
}
