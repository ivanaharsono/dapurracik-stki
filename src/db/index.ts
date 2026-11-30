import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const DEFAULT_DATABASE_URL =
  "postgresql://dapurracik:dapurracik_dev_password@localhost:5432/dapurracik";

const globalForDb = globalThis as unknown as {
  __dapurracikPool?: Pool;
};

export const pool =
  globalForDb.__dapurracikPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__dapurracikPool = pool;
}

export const db = drizzle(pool, { schema });
