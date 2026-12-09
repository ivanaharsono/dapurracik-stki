import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ??
      (process.env.NODE_ENV === "production" &&
       process.env.NEXT_PHASE !== "phase-production-build"
        ? (() => {
            throw new Error("DATABASE_URL wajib tersedia pada environment production.");
          })()
        : "postgresql://dapurracik:dapurracik_dev_password@localhost:5432/dapurracik"),
  },
});
