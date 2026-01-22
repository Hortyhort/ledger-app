import "./server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "./env";
import * as schema from "./schema";

type GlobalWithPool = typeof globalThis & {
  __ledgerPool?: Pool;
};

const globalForPool = globalThis as GlobalWithPool;

const pool =
  globalForPool.__ledgerPool ??
  new Pool({
    connectionString: env.DATABASE_URL
  });

if (process.env.NODE_ENV !== "production") {
  globalForPool.__ledgerPool = pool;
}

export const db = drizzle(pool, { schema });
