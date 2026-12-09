import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const DEVELOPMENT_DATABASE_URL =
  "postgresql://dapurracik:dapurracik_dev_password@localhost:5432/dapurracik";

const databaseUrl = process.env.DATABASE_URL;
const isProductionBuild =
  process.env.NEXT_PHASE === "phase-production-build";
if (!databaseUrl && process.env.NODE_ENV === "production" && !isProductionBuild) {
  throw new Error(
    "DATABASE_URL wajib tersedia pada environment production. Konfigurasi database development tidak boleh digunakan."
  );
}

const globalForDb = globalThis as unknown as {
  __dapurracikPool?: Pool;
};

export const pool =
  globalForDb.__dapurracikPool ??
  new Pool({
    connectionString: databaseUrl ?? DEVELOPMENT_DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__dapurracikPool = pool;
}

export const db = drizzle(pool, { schema });
