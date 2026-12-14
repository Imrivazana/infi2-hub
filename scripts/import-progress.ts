// Imports a progress file into the database for one user, from the command line.
// The site has the same thing as a button (footer, "ייבוא מקובץ"); this script is
// for restores when the site itself is unavailable.
//
//   DATABASE_URL=... npm run import-progress -- ./infi2-progress-export.json you@gmail.com
//
// The user must have signed in to the site once, so their account row exists.
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { connectionFromUrl } from "../src/db/url";
import { stateFromImport, MAX_STATE_BYTES } from "../src/lib/state";

async function main() {
  const [file, email] = process.argv.slice(2);
  if (!file || !email) {
    console.error("usage: npm run import-progress -- <file.json> <email>");
    process.exit(2);
  }
  const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!raw) throw new Error("Set DATABASE_URL (or POSTGRES_URL_NON_POOLING)");
  const text = readFileSync(file, "utf8");
  if (text.length > MAX_STATE_BYTES) throw new Error("file too large");
  const state = stateFromImport(JSON.parse(text));

  const { url, ssl } = connectionFromUrl(raw);
  const sql = postgres(url, { ssl, prepare: false, max: 1 });
  try {
    const [u] = await sql<{ id: string }[]>`select id from "user" where lower(email) = lower(${email}) limit 1`;
    if (!u) throw new Error(`No user ${email}. Sign in to the site once first.`);
    const [row] = await sql<{ version: number }[]>`
      insert into hub_state (user_id, data, version) values (${u.id}, ${sql.json(state as never)}, 1)
      on conflict (user_id) do update set data = excluded.data, version = hub_state.version + 1, updated_at = now()
      returning version`;
    console.log(`Imported ${file} for ${email} (version ${row.version}).`);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
