// Builds postgres.js options from the connection string. Supabase's Vercel
// integration adds query parameters (for example `supa=...`) that Postgres would
// reject as unknown settings, so only sslmode is kept.
export function connectionFromUrl(raw: string) {
  const url = new URL(raw);
  const sslmode = url.searchParams.get("sslmode");
  url.search = "";
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  const ssl = sslmode === "disable" || (local && !sslmode) ? false : ("require" as const);
  return { url: url.toString(), ssl };
}

export function databaseUrl(kind: "pooled" | "direct" = "pooled"): string | undefined {
  const env = process.env;
  return kind === "direct"
    ? env.POSTGRES_URL_NON_POOLING ?? env.DATABASE_URL_DIRECT ?? env.DATABASE_URL ?? env.POSTGRES_URL
    : env.POSTGRES_URL ?? env.DATABASE_URL;
}
