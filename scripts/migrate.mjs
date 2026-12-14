// Applies pending SQL migrations from ./drizzle before the production build.
// Runs on Vercel production builds (VERCEL_ENV=production) or when MIGRATE=1.
// Migrations must stay backwards compatible (add columns/tables, never drop or
// rename in the same release), because the previous deployment keeps serving
// until the new one is live. If a migration fails, the build fails and the
// current production deployment stays as it is.
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const env = process.env;
const shouldRun = env.MIGRATE === "1" || env.VERCEL_ENV === "production";
if (!shouldRun) {
  console.log(`[migrate] skipped (VERCEL_ENV=${env.VERCEL_ENV ?? "unset"})`);
  process.exit(0);
}

const candidates = [env.POSTGRES_URL_NON_POOLING, env.DATABASE_URL_DIRECT, env.DATABASE_URL, env.POSTGRES_URL].filter(Boolean);
if (!candidates.length) {
  // First deploy, before the database is connected: build the app anyway.
  // /api/health reports "database: not configured" until it is.
  console.warn("[migrate] skipped: no database URL yet (connect Supabase, then redeploy)");
  process.exit(0);
}

function conn(raw) {
  const url = new URL(raw);
  const sslmode = url.searchParams.get("sslmode");
  url.search = "";
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  return { url: url.toString(), ssl: sslmode === "disable" || (local && !sslmode) ? false : "require" };
}

let lastError;
for (const raw of [...new Set(candidates)]) {
  const { url, ssl } = conn(raw);
  const sql = postgres(url, { ssl, prepare: false, max: 1, connect_timeout: 15, onnotice: () => {} });
  try {
    await migrate(drizzle({ client: sql }), { migrationsFolder: "./drizzle" });
    console.log(`[migrate] done (${new URL(url).hostname})`);
    await sql.end();
    process.exit(0);
  } catch (e) {
    lastError = e;
    console.warn(`[migrate] failed on ${new URL(url).hostname}: ${e?.message ?? e}`);
    await sql.end({ timeout: 1 }).catch(() => {});
  }
}
console.error("[migrate] all connection options failed");
console.error(lastError);
process.exit(1);
