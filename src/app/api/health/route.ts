import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db, dbConfigured } from "@/db";
import { json } from "@/lib/http";

// Public liveness check for uptime monitors and post-deploy verification.
// Reports only whether the app and database respond, never any data.
export async function GET() {
  await connection();
  let database: "ok" | "error" | "not configured" = "not configured";
  if (dbConfigured) {
    try {
      await db.execute(sql`select 1`);
      database = "ok";
    } catch {
      database = "error";
    }
  }
  const ok = database === "ok";
  return json(
    {
      ok,
      database,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      env: process.env.VERCEL_ENV ?? "local",
    },
    ok ? 200 : 503,
  );
}
