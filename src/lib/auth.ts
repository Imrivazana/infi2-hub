import "server-only";
import { hkdfSync } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { isAllowedEmail } from "./allowlist";

export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";

function baseURL(): string {
  const env = process.env;
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
}

// BETTER_AUTH_SECRET if set. Otherwise a key derived (HKDF-SHA256) from a secret the
// Supabase integration already provides, so there is no extra secret to create by
// hand. Rotating that Supabase secret signs you out and asks you to reconnect the
// calendar once; set BETTER_AUTH_SECRET explicitly to decouple them.
function authSecret(): string | undefined {
  const env = process.env;
  if (env.BETTER_AUTH_SECRET) return env.BETTER_AUTH_SECRET;
  const master = env.SUPABASE_JWT_SECRET ?? env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY ?? env.POSTGRES_PASSWORD;
  if (!master) return undefined;
  return Buffer.from(hkdfSync("sha256", master, "infi2-hub", "better-auth-secret", 32)).toString("base64");
}

export const auth = betterAuth({
  appName: "אינפי 2",
  baseURL: baseURL(),
  secret: authSecret(),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      // Offline access gives a refresh token, so the calendar keeps working
      // after the one-hour access token expires.
      accessType: "offline",
      prompt: "select_account consent",
      scope: [CALENDAR_SCOPE],
    },
  },
  account: {
    encryptOAuthTokens: true,
    updateAccountOnSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isAllowedEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: "This account is not allowed" });
          }
          return { data: user };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
