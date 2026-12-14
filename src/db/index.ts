import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { connectionFromUrl, databaseUrl } from "./url";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

export const dbConfigured = Boolean(databaseUrl("pooled"));

function client() {
  if (globalForDb.pg) return globalForDb.pg;
  // postgres.js connects lazily, so a missing URL only fails when a query runs
  // (and /api/health reports it). This keeps `next build` working without a DB.
  const { url, ssl } = connectionFromUrl(databaseUrl("pooled") ?? "postgres://unset@127.0.0.1:1/unset");
  // prepare:false is required behind Supabase's transaction pooler (port 6543).
  const sql = postgres(url, { ssl, prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10 });
  globalForDb.pg = sql;
  return sql;
}

export const db = drizzle({ client: client(), schema });
export { schema };
